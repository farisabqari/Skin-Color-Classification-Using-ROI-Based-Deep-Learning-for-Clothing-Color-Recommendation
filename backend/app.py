"""
Flask App - Skin Tone AI Professional
Migrasi dari Streamlit ke Flask + TailwindCSS
"""

import os
from pathlib import Path
import cv2
import numpy as np
import base64
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from tensorflow.keras.applications.efficientnet import preprocess_input

# Limit TF GPU memory growth so PyTorch/YOLO doesn't crash
physical_devices = tf.config.list_physical_devices('GPU')
try:
    for gpu in physical_devices:
        tf.config.experimental.set_memory_growth(gpu, True)
except:
    pass

from ultralytics import YOLO
from collections import Counter
import mysql.connector
from datetime import datetime
import colorsys

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ===== CONFIGURATION =====
LABELS = ['dark', 'light', 'mid-dark', 'mid-light']
CONFIDENCE_THRES = 0.35
MIN_FACE_SIZE = 80
BRIGHTNESS_MIN = 70
BRIGHTNESS_MAX = 210
SKIN_RATIO_MIN = 0.4

# ===== DATABASE CONFIG =====
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Default XAMPP/MySQL password is empty
    'database': 'skin_tone_db'
}

# ===== LOAD MODELS =====
BASE_PATH = Path(__file__).resolve().parents[1]  # root project
yolo_model = None
skin_model = None
clothing_model = None

def load_models():
    global yolo_model, skin_model, clothing_model
    
    # 1. Load YOLO Face Model
    if yolo_model is None:
        yolo_path = BASE_PATH / "YOLOv8n Face.pt"
        print("YOLO path:", yolo_path, "exists:", yolo_path.exists())
        if yolo_path.exists():
            yolo_model = YOLO(str(yolo_path))
            print("Loaded custom YOLO Face model.")
        else:
            print(f"[{datetime.now()}] WARNING: '{yolo_path}' not found. Using standard 'yolov8n.pt' as fallback.")
            yolo_model = YOLO("yolov8n.pt")

    # 2. Load Clothing Segmentation Model
    if clothing_model is None:
        seg_path = BASE_PATH / "yolov8n-seg.pt"
        print("Seg path:", seg_path, "exists:", seg_path.exists())
        clothing_model = YOLO(str(seg_path))

    # 3. Load Skin Tone Model
    if skin_model is None:
        skin_path = BASE_PATH / "multi_roi_final.keras"
        
        if not skin_path.exists():
            raise FileNotFoundError(f"Model file not found: {skin_path}")

        print("Loading skin model from:", skin_path, "exists:", skin_path.exists())

        try:
            skin_model = tf.keras.models.load_model(str(skin_path), compile=False)
            print("✅ Skin model loaded | input shape:", skin_model.input_shape)
        except Exception as e:
            print("❌ MODEL LOAD ERROR:", e)
            raise
    
    return yolo_model, skin_model, clothing_model

# ===== DATABASE FUNCTIONS =====
def get_db_connection():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except mysql.connector.Error as err:
        print(f"Error connecting to database: {err}")
        return None

def init_db():
    try:
        # create db if not exists
        temp_config = DB_CONFIG.copy()
        db_name = temp_config.pop("database")
        conn = mysql.connector.connect(**temp_config)
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name}")
        conn.close()

        conn = get_db_connection()
        if not conn:
            return

        cursor = conn.cursor()

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS analysis_sessions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          source VARCHAR(20) DEFAULT 'upload',
          original_image_base64 LONGTEXT NULL,
          annotated_image_base64 LONGTEXT NULL
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS detected_faces (
          id INT AUTO_INCREMENT PRIMARY KEY,
          session_id INT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

          skin_tone VARCHAR(50) NULL,
          confidence FLOAT NULL,
          brightness FLOAT NULL,
          skin_ratio FLOAT NULL,

          skin_hex VARCHAR(10) NULL,

          undertone VARCHAR(80) NULL,
          season VARCHAR(50) NULL,
          description TEXT NULL,

          recommended_cloth_hex VARCHAR(10) NULL,

          x1 INT NULL, y1 INT NULL, x2 INT NULL, y2 INT NULL,

          CONSTRAINT fk_faces_session
            FOREIGN KEY (session_id) REFERENCES analysis_sessions(id)
            ON DELETE CASCADE
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS color_recommendations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          face_id INT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

          type ENUM('good','avoid') NOT NULL,
          name VARCHAR(80) NULL,
          hex VARCHAR(10) NOT NULL,
          score FLOAT NULL,
          stars INT NULL,
          reason TEXT NULL,

          score_undertone INT NULL,
          score_contrast INT NULL,
          score_harmony INT NULL,

          CONSTRAINT fk_colors_face
            FOREIGN KEY (face_id) REFERENCES detected_faces(id)
            ON DELETE CASCADE
        )
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS tryon_results (
          id INT AUTO_INCREMENT PRIMARY KEY,
          face_id INT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

          target_hex VARCHAR(10) NOT NULL,
          tryon_image_base64 LONGTEXT NOT NULL,

          CONSTRAINT fk_tryon_face
            FOREIGN KEY (face_id) REFERENCES detected_faces(id)
            ON DELETE CASCADE
        )
        """)

        conn.commit()
        conn.close()
        print("Database initialized successfully (4 tables)!")
    except Exception as e:
        print(f"Database initialization failed: {e}")

def save_analysis_session(source="upload", original_b64=None, annotated_b64=None):
    conn = get_db_connection()
    if not conn:
        return None
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO analysis_sessions (source, original_image_base64, annotated_image_base64)
            VALUES (%s, %s, %s)
            """,
            (source, original_b64, annotated_b64)
        )
        conn.commit()
        return cursor.lastrowid
    except Exception as e:
        print(f"Error saving analysis session: {e}")
        return None
    finally:
        conn.close()


def save_detected_face(session_id, face_result, bbox=None):
    """
    face_result = item results[-1] kamu (dict):
      skin_tone, confidence, brightness, skin_ratio,
      skin_color{'hex'}, recommendation{undertone, season, description},
      recommended_cloth_color
    """
    conn = get_db_connection()
    if not conn:
        return None
    try:
        rec = face_result.get("recommendation") or {}
        skin_hex = (face_result.get("skin_color") or {}).get("hex")

        x1=y1=x2=y2=None
        if bbox and len(bbox) == 4:
            x1,y1,x2,y2 = bbox

        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO detected_faces
              (session_id, skin_tone, confidence, brightness, skin_ratio,
               skin_hex, undertone, season, description, recommended_cloth_hex,
               x1,y1,x2,y2)
            VALUES
              (%s,%s,%s,%s,%s, %s,%s,%s,%s,%s, %s,%s,%s,%s)
            """,
            (
                session_id,
                face_result.get("skin_tone"),
                face_result.get("confidence"),
                face_result.get("brightness"),
                face_result.get("skin_ratio"),
                skin_hex,
                rec.get("undertone"),
                rec.get("season"),
                rec.get("description"),
                face_result.get("recommended_cloth_color"),
                x1,y1,x2,y2
            )
        )
        conn.commit()
        return cursor.lastrowid
    except Exception as e:
        print(f"Error saving detected face: {e}")
        return None
    finally:
        conn.close()


def save_color_recommendations(face_id, recommendation):
    """
    recommendation dict kamu:
      good: [{name, hex, score, stars, reason, score_details{...}}]
      avoid: [...]
    """
    conn = get_db_connection()
    if not conn:
        return
    try:
        cursor = conn.cursor()

        def insert_many(items, typ):
            for c in items:
                details = c.get("score_details") or {}
                cursor.execute(
                    """
                    INSERT INTO color_recommendations
                      (face_id, type, name, hex, score, stars, reason,
                       score_undertone, score_contrast, score_harmony)
                    VALUES
                      (%s,%s,%s,%s,%s,%s,%s, %s,%s,%s)
                    """,
                    (
                        face_id,
                        typ,
                        c.get("name"),
                        c.get("hex"),
                        c.get("score"),
                        c.get("stars"),
                        c.get("reason"),
                        details.get("undertone_match"),
                        details.get("contrast"),
                        details.get("harmony"),
                    )
                )

        insert_many(recommendation.get("good") or [], "good")
        insert_many(recommendation.get("avoid") or [], "avoid")

        conn.commit()
    except Exception as e:
        print(f"Error saving color recommendations: {e}")
    finally:
        conn.close()

def save_tryon_result(face_id, target_hex, tryon_data_url):
    conn = get_db_connection()
    if not conn:
        return None
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO tryon_results (face_id, target_hex, tryon_image_base64)
            VALUES (%s, %s, %s)
            """,
            (face_id, target_hex, tryon_data_url)
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()


def get_last_face_id():
    conn = get_db_connection()
    if not conn:
        return None
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM detected_faces ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
        return row[0] if row else None
    finally:
        conn.close()

def save_scan_result(result):
    """Save scan result to database"""
    try:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor()
            query = """
                INSERT INTO scans 
                (skin_tone, confidence, brightness, skin_ratio, skin_color_hex, validation_status) 
                VALUES (%s, %s, %s, %s, %s, %s)
            """
            val = (
                result['skin_tone'],
                result['confidence'],
                result['brightness'],
                result['skin_ratio'],
                result['skin_color']['hex'],
                "valid"
            )
            cursor.execute(query, val)
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"Failed to save to database: {e}")

    # Remove existing segmentation function and helper
    pass

def segment_clothes_top_only(img, face_bbox):
    """
    Fokus hanya area atasan (t-shirt/shirt/jaket).
    Strategi:
    1) Ambil person mask dari YOLOv8-seg
    2) Buat ROI torso atas berdasarkan bbox wajah
    3) Exclude wajah + skin mask (tangan/leher)
    4) Bersihkan mask: ambil komponen terbesar di ROI + filter area kecil
    """
    global clothing_model
    h, w = img.shape[:2]

    # 1) YOLO segmentation: person mask
    results = clothing_model(img, classes=[0], verbose=False)  # person
    person_mask = np.zeros((h, w), dtype=np.uint8)

    for r in results:
        if r.masks is None:
            continue
        for mask in r.masks.data:
            m = mask.cpu().numpy()
            m = cv2.resize(m, (w, h))
            person_mask = cv2.bitwise_or(person_mask, (m > 0.5).astype(np.uint8) * 255)

    if cv2.countNonZero(person_mask) == 0:
        return None

    # 2) ROI atasan berdasarkan wajah
    x1, y1, x2, y2 = map(int, face_bbox)
    face_w = max(1, x2 - x1)
    face_h = max(1, y2 - y1)
    cx = (x1 + x2) // 2

    # ROI: mulai sedikit di bawah dagu
    roi_y1 = min(h - 1, int(y2 + 0.10 * face_h))

    # tinggi atasan kira-kira 2.2 - 2.8x tinggi wajah
    roi_y2 = min(h, int(y2 + 2.6 * face_h))

    # lebar atasan kira-kira 1.6 - 2.2x lebar wajah
    roi_x1 = max(0, int(cx - 1.15 * face_w))
    roi_x2 = min(w, int(cx + 1.15 * face_w))

    # mask ROI
    roi_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(roi_mask, (roi_x1, roi_y1), (roi_x2, roi_y2), 255, -1)

    # 3) Exclude face area (lebih besar dikit biar leher atas ikut hilang)
    face_block = person_mask.copy()
    fy1 = max(0, int(y1 - 0.10 * face_h))
    fy2 = min(h, int(y2 + 0.25 * face_h))
    fx1 = max(0, int(x1 - 0.15 * face_w))
    fx2 = min(w, int(x2 + 0.15 * face_w))
    cv2.rectangle(face_block, (fx1, fy1), (fx2, fy2), 0, -1)

    # 4) Skin mask (YCrCb) untuk buang tangan/leher
    ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
    skin_mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))

    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    skin_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_OPEN, k, iterations=1)
    skin_mask = cv2.dilate(skin_mask, k, iterations=2)

    # 5) Candidate clothing mask = person ∩ ROI ∩ (not skin)
    clothing = cv2.bitwise_and(face_block, roi_mask)
    clothing = cv2.bitwise_and(clothing, cv2.bitwise_not(skin_mask))

    # 6) Bersihkan: hilangkan komponen kecil (strap / noise)
    clothing = cv2.morphologyEx(clothing, cv2.MORPH_OPEN, k, iterations=2)

    # 7) Ambil komponen terbesar di ROI (biasanya torso)
    num, labels, stats, _ = cv2.connectedComponentsWithStats(clothing, connectivity=8)
    if num <= 1:
        return None

    # stats: [label, x, y, w, h, area]
    areas = stats[1:, cv2.CC_STAT_AREA]
    best_idx = 1 + int(np.argmax(areas))
    best_area = stats[best_idx, cv2.CC_STAT_AREA]

    # threshold area minimal (biar nggak cuma kecil)
    if best_area < 0.01 * (w * h):
        return None

    top_mask = np.zeros((h, w), dtype=np.uint8)
    top_mask[labels == best_idx] = 255

    # 8) Feather edges biar blending halus
    top_mask = cv2.GaussianBlur(top_mask, (7, 7), 0)

    return top_mask

def segment_top_only_stable(img, face_bbox=None):
    """
    Segmentation V3: Stable Top-Only
    - Uses person mask from YOLO-seg.
    - Broader ROI (15% - 75% height) to cover full torso.
    - Less aggressive skin removal (morph close).
    - Dilates mask to ensure full coverage of clothes (jackets).
    - Preserves small components.
    """
    global clothing_model
    h, w = img.shape[:2]

    results = clothing_model(img, classes=[0], verbose=False)
    person_mask = np.zeros((h, w), dtype=np.uint8)

    for r in results:
        if r.masks is None:
            continue
        for mask in r.masks.data:
            m = mask.cpu().numpy()
            m = cv2.resize(m, (w, h))
            person_mask = cv2.bitwise_or(
                person_mask,
                (m > 0.5).astype(np.uint8) * 255
            )

    if cv2.countNonZero(person_mask) == 0:
        return None

    # Bounding box badan
    ys, xs = np.where(person_mask > 0)
    px1, px2 = int(xs.min()), int(xs.max())
    py1, py2 = int(ys.min()), int(ys.max())

    pw = px2 - px1
    ph = py2 - py1

    # 🔥 Lebih luas sekarang
    roi_y1 = py1 + int(0.15 * ph)
    roi_y2 = py1 + int(0.75 * ph)
    roi_x1 = px1 + int(0.05 * pw)
    roi_x2 = px1 + int(0.95 * pw)
    
    # Boundary checks
    roi_y1 = max(0, min(h-1, roi_y1))
    roi_y2 = max(0, min(h, roi_y2))
    roi_x1 = max(0, min(w-1, roi_x1))
    roi_x2 = max(0, min(w, roi_x2))

    roi_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(roi_mask, (roi_x1, roi_y1), (roi_x2, roi_y2), 255, -1)

    # Exclude wajah saja (tanpa terlalu agresif)
    if face_bbox:
        x1, y1, x2, y2 = face_bbox
        cv2.rectangle(
            roi_mask,
            (max(0, x1 - 20), max(0, y1 - 20)),
            (min(w, x2 + 20), min(h, y2 + 30)),
            0,
            -1
        )

    clothing = cv2.bitwise_and(person_mask, roi_mask)

    # 🔥 Jangan terlalu keras hapus skin
    # hanya open kecil saja
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    clothing = cv2.morphologyEx(clothing, cv2.MORPH_CLOSE, k, iterations=2)

    # 🔥 Expand supaya jaket penuh
    clothing = cv2.dilate(clothing, k, iterations=2)

    # Feather halus
    clothing = cv2.GaussianBlur(clothing, (9, 9), 0)

    return clothing


def segment_top_only_from_person(img, face_bbox=None):
    """
    Top-only (atasan) berdasarkan bounding box PERSON dari person_mask.
    Lebih stabil daripada pakai ukuran wajah.
    """
    global clothing_model
    h, w = img.shape[:2]

    # 1) person mask dari YOLO-seg
    results = clothing_model(img, classes=[0], verbose=False)  # person
    person_mask = np.zeros((h, w), dtype=np.uint8)

    for r in results:
        if r.masks is None:
            continue
        for mask in r.masks.data:
            m = mask.cpu().numpy()
            m = cv2.resize(m, (w, h))
            person_mask = cv2.bitwise_or(person_mask, (m > 0.5).astype(np.uint8) * 255)

    if cv2.countNonZero(person_mask) == 0:
        return None

    # 2) bounding box badan dari person_mask
    ys, xs = np.where(person_mask > 0)
    if len(xs) == 0 or len(ys) == 0:
        return None

    px1, px2 = int(xs.min()), int(xs.max())
    py1, py2 = int(ys.min()), int(ys.max())
    pw, ph = (px2 - px1), (py2 - py1)
    if pw < 50 or ph < 80:
        return None

    # 3) ROI “atasan”: ambil bagian atas torso
    #    tweak angka ini kalau mau lebih atas / lebih bawah:
    roi_y1 = py1 + int(0.18 * ph)   # skip kepala
    roi_y2 = py1 + int(0.65 * ph)   # sampai dada/perut atas
    roi_x1 = px1 + int(0.12 * pw)   # buang pinggir (tangan sering di pinggir)
    roi_x2 = px1 + int(0.88 * pw)

    roi_y1 = max(0, min(h - 1, roi_y1))
    roi_y2 = max(0, min(h, roi_y2))
    roi_x1 = max(0, min(w - 1, roi_x1))
    roi_x2 = max(0, min(w, roi_x2))

    roi_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(roi_mask, (roi_x1, roi_y1), (roi_x2, roi_y2), 255, -1)

    # 4) exclude wajah (kalau ada)
    if face_bbox:
        x1, y1, x2, y2 = map(int, face_bbox)
        fh = max(1, y2 - y1)
        fy2 = min(h, int(y2 + 0.30 * fh))  # buang leher atas juga
        cv2.rectangle(roi_mask, (max(0, x1 - 30), max(0, y1 - 30)),
                      (min(w, x2 + 30), fy2), 0, -1)

    # 5) buang skin (tangan/leher)
    ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
    skin_mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    skin_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_OPEN, k, iterations=1)
    skin_mask = cv2.dilate(skin_mask, k, iterations=2)

    # 6) candidate = person ∩ roi ∩ not skin
    clothing = cv2.bitwise_and(person_mask, roi_mask)
    clothing = cv2.bitwise_and(clothing, cv2.bitwise_not(skin_mask))

    # 7) bersihkan + ambil komponen terbesar (atasan)
    clothing = cv2.morphologyEx(clothing, cv2.MORPH_OPEN, k, iterations=2)

    num, labels, stats, _ = cv2.connectedComponentsWithStats(clothing, connectivity=8)
    if num <= 1:
        return None

    areas = stats[1:, cv2.CC_STAT_AREA]
    best = 1 + int(np.argmax(areas))
    best_area = stats[best, cv2.CC_STAT_AREA]

    # kalau terlalu kecil, anggap gagal
    if best_area < 0.006 * (w * h):
        return None

    top_mask = np.zeros((h, w), dtype=np.uint8)
    top_mask[labels == best] = 255

    # feather
    top_mask = cv2.GaussianBlur(top_mask, (7, 7), 0)
    return top_mask

def recolor_clothes_smart(img, mask, target_hex, intensity=0.6):
    """
    Recolor clothes maintaining texture using blending
    """
    if mask is None or np.count_nonzero(mask) == 0:
        return img
        
    # Prepare target color
    rgb = hex_to_rgb(target_hex)
    bgr_target = (rgb[2], rgb[1], rgb[0])
    
    # Convert image to HLS
    hls = cv2.cvtColor(img, cv2.COLOR_BGR2HLS).astype(np.float32)
    target_hls = cv2.cvtColor(np.uint8([[bgr_target]]), cv2.COLOR_BGR2HLS)[0][0]
    
    # Create colored layer
    colored_layer = np.full_like(img, bgr_target)
    
    # Soft Light / Color blend emulation
    # We replace Hue and Saturation, keep Luminosity (with some adjustment)
    
    # Mask to 0-1 range
    mask_norm = mask.astype(np.float32) / 255.0
    
    # Apply new Hue and Saturation
    hls[:, :, 0] = np.where(mask > 0, target_hls[0], hls[:, :, 0]) # Hue
    hls[:, :, 1] = np.where(mask > 0, hls[:, :, 1], hls[:, :, 1])  # Keep original L for texture
    hls[:, :, 2] = np.where(mask > 0, target_hls[2] * 0.8 + hls[:, :, 2] * 0.2, hls[:, :, 2]) # Saturation blend
    
    # Convert back
    result = cv2.cvtColor(hls.astype(np.uint8), cv2.COLOR_HLS2BGR)
    
    # Blend with original using mask to handle edges smoothly
    # Expand mask diff for blending
    img_float = img.astype(np.float32)
    res_float = result.astype(np.float32)
    
    mask_3d = np.repeat(mask_norm[:, :, np.newaxis], 3, axis=2)
    
    final = img_float * (1 - mask_3d) + res_float * mask_3d
    
    return final.astype(np.uint8)

@app.route('/api/tryon', methods=['POST'])
def api_tryon():
    try:
        data = request.json
        img_b64 = data.get('image_base64')
        target_hex = data.get('target_hex')
        intensity = float(data.get('intensity', 0.65))  # 0.4 - 0.8
        
        if not img_b64 or not target_hex:
            return jsonify({'error': 'Missing data'}), 400
            
        if ',' in img_b64:
            img_b64 = img_b64.split(',')[1]

        img_bytes = base64.b64decode(img_b64)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        load_models()

        # Detect face -> pick largest face
        faces = yolo_model(img, verbose=False)
        best_bbox, best_area = None, 0
        for r in faces:
            for box in r.boxes:
                # Fix map iterator issue
                x1, y1, x2, y2 = [int(v) for v in box.xyxy[0].tolist()]
                area = (x2 - x1) * (y2 - y1)
                if area > best_area:
                    best_area = area
                    best_bbox = [x1, y1, x2, y2]

        if not best_bbox:
            return jsonify({'error': 'No face detected'}), 400

        # Segment V3 (Stable)
        mask = segment_top_only_stable(img, best_bbox)
        if mask is None:
             # Fallback to previous heuristic as last resort
             print("Segment V3 failed, falling back to V2")
             mask = segment_top_only_from_person(img, best_bbox)

        # Recolor
        result_img = recolor_clothes_smart(img, mask, target_hex, intensity=intensity)

        # Debug overlay (optional) biar kamu lihat mask-nya
        debug_overlay = None
        if mask is not None and np.count_nonzero(mask) > 0:
            overlay = img.copy()
            # Green overlay for valid mask area
            overlay[mask > 30] = (0.4 * overlay[mask > 30] + 0.6 * np.array([0, 255, 0])).astype(np.uint8)
            
            _, obuf = cv2.imencode('.jpg', overlay)
            debug_overlay = "data:image/jpeg;base64," + base64.b64encode(obuf).decode("utf-8")

        _, buffer = cv2.imencode('.jpg', result_img)
        res_b64 = base64.b64encode(buffer).decode('utf-8')
        tryon_data_url = f"data:image/jpeg;base64,{res_b64}"

        # Simpan kalau ada face_id (optional, logic lama)
        face_id = data.get("face_id")
        tryon_id = None
        if face_id:
             tryon_id = save_tryon_result(face_id, target_hex, tryon_data_url)

        return jsonify({
            'success': True,
            'tryon_id': tryon_id,
            'tryon_image': tryon_data_url,
            'debug_mask_overlay': debug_overlay
        })

    except Exception as e:
        print("Try-On Error:", e)
        return jsonify({'error': str(e)}), 500
    

# ===== HELPER FUNCTIONS =====
def correct_white_balance(img):
    """Gray World Algorithm untuk white balance"""
    result = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    avg_a = np.average(result[:, :, 1])
    avg_b = np.average(result[:, :, 2])
    result[:, :, 1] = result[:, :, 1] - ((avg_a - 128) * (result[:, :, 0] / 255.0) * 1.1)
    result[:, :, 2] = result[:, :, 2] - ((avg_b - 128) * (result[:, :, 0] / 255.0) * 1.1)
    return cv2.cvtColor(result, cv2.COLOR_LAB2BGR)

def apply_clahe(img):
    """CLAHE untuk normalisasi kontras"""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l = clahe.apply(l)
    lab = cv2.merge([l, a, b])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)

def smart_crop_face(x1, y1, x2, y2, ratio=0.3):
    """Crop 30% area tengah wajah"""
    w, h = x2 - x1, y2 - y1
    new_w, new_h = int(w * ratio), int(h * ratio)
    cx, cy = x1 + w // 2, y1 + h // 2
    return cx - new_w // 2, cy - new_h // 2, cx + new_w // 2, cy + new_h // 2

def check_brightness(face_crop):
    """Cek brightness"""
    gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY)
    brightness = np.mean(gray)
    if brightness < BRIGHTNESS_MIN:
        return False, brightness, "Terlalu gelap"
    elif brightness > BRIGHTNESS_MAX:
        return False, brightness, "Terlalu terang"
    return True, brightness, "OK"

def create_skin_mask(img):
    """Skin locus mask menggunakan YCbCr"""
    ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
    mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
    return mask

def extract_skin_color(face_crop):
    """
    Extract average skin color from face crop using skin mask.
    Returns hex color code and RGB values.
    """
    # Create skin mask
    mask = create_skin_mask(face_crop)
    
    # Apply mask to get only skin pixels
    skin_pixels = face_crop[mask > 0]
    
    if len(skin_pixels) == 0:
        # Fallback: use center region average
        h, w = face_crop.shape[:2]
        center = face_crop[h//4:3*h//4, w//4:3*w//4]
        avg_color = np.mean(center, axis=(0, 1))
    else:
        # Calculate average color of skin pixels
        avg_color = np.mean(skin_pixels, axis=0)
    
    # Convert BGR to RGB
    b, g, r = int(avg_color[0]), int(avg_color[1]), int(avg_color[2])
    
    # Convert to hex
    hex_color = '#{:02x}{:02x}{:02x}'.format(r, g, b)
    
    return {
        'hex': hex_color,
        'rgb': {'r': r, 'g': g, 'b': b}
    }

def get_multi_region_crops(frame, x1, y1, x2, y2):
    """Ambil multiple regions dari wajah - disamakan dengan training"""
    h_img, w_img = frame.shape[:2]

    x1 = max(0, x1)
    y1 = max(0, y1)
    x2 = min(w_img, x2)
    y2 = min(h_img, y2)

    face_crop = frame[y1:y2, x1:x2]
    if face_crop.size == 0:
        return [], []

    h, w = face_crop.shape[:2]
    rois = {
        "forehead": face_crop[int(h*0.08):int(h*0.28), int(w*0.28):int(w*0.72)],
        "left_cheek": face_crop[int(h*0.35):int(h*0.68), int(w*0.08):int(w*0.32)],
        "right_cheek": face_crop[int(h*0.35):int(h*0.68), int(w*0.68):int(w*0.92)],
        "nose_chin": face_crop[int(h*0.35):int(h*0.78), int(w*0.32):int(w*0.68)],
    }

    regions = []
    region_names = []

    for name in ["forehead", "left_cheek", "right_cheek", "nose_chin"]:
        roi = rois.get(name)
        if roi is not None and roi.size > 0 and roi.shape[0] > 20 and roi.shape[1] > 20:
            regions.append(roi)
            region_names.append(name)

    print(f"DEBUG: Generated {len(regions)} regions: {region_names}")
    return regions, region_names

def ensemble_predict(regions, use_clahe=True, use_white_balance=True):
    """Ensemble prediction dari multiple regions"""
    global skin_model
    if skin_model is None:
        raise RuntimeError("skin_model is None. Model not loaded.")

    if not regions:
        return None, 0.0, []
    
    print("ensemble_predict regions:", len(regions))
    print("skin_model is None?", skin_model is None)
    
    predictions = []
    raw_predictions = []
    
    for region in regions:
        processed = region.copy()
        
        if use_white_balance:
            processed = correct_white_balance(processed)
        if use_clahe:
            processed = apply_clahe(processed)
        
        try:
            resized = cv2.resize(processed, (224, 224))
            rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32)
            img_array = np.expand_dims(preprocess_input(rgb), axis=0)
            
            pred = skin_model.predict(img_array, verbose=0)
            print("pred shape:", pred.shape, "pred:", pred[0])
            idx = np.argmax(pred)
            conf = float(pred[0][idx])
            label = LABELS[idx]
            
            predictions.append({'label': label, 'confidence': conf})
            raw_predictions.append(pred[0])
        except Exception as e:
            print("CNN predict error:", repr(e))
            continue
    
    if not predictions:
        return None, 0.0, []
    
    avg_pred = np.mean(raw_predictions, axis=0)
    final_idx = np.argmax(avg_pred)
    final_label = LABELS[final_idx]
    final_confidence = float(avg_pred[final_idx])
    
    # Boost for ensemble
    confidence_boost = min(0.10, (len(predictions) - 1) * 0.02)
    final_confidence = min(1.0, final_confidence + confidence_boost)
    
    return final_label, final_confidence, predictions

# ===== DYNAMIC COLOR RECOMMENDATION SYSTEM =====

# 1. Candidate Color Pool (30+ Colors)
CANDIDATE_COLORS = [
    # Neutrals
    {"name": "Black", "hex": "#000000", "category": "Neutral"},
    {"name": "White", "hex": "#FFFFFF", "category": "Neutral"},
    {"name": "Cream", "hex": "#FFFDD0", "category": "Neutral"},
    {"name": "Navy Blue", "hex": "#000080", "category": "Neutral"},
    {"name": "Charcoal", "hex": "#36454F", "category": "Neutral"},
    {"name": "Camel", "hex": "#C19A6B", "category": "Neutral"},
    {"name": "Gray", "hex": "#808080", "category": "Neutral"},
    {"name": "Beige", "hex": "#F5F5DC", "category": "Neutral"},
    
    # Jewel Tones
    {"name": "Emerald", "hex": "#50C878", "category": "Jewel"},
    {"name": "Sapphire", "hex": "#0F52BA", "category": "Jewel"},
    {"name": "Ruby", "hex": "#E0115F", "category": "Jewel"},
    {"name": "Amethyst", "hex": "#9966CC", "category": "Jewel"},
    {"name": "Royal Blue", "hex": "#4169E1", "category": "Jewel"},
    {"name": "Deep Purple", "hex": "#36013F", "category": "Jewel"},
    
    # Earth Tones
    {"name": "Olive", "hex": "#808000", "category": "Earth"},
    {"name": "Terracotta", "hex": "#E2725B", "category": "Earth"},
    {"name": "Mustard", "hex": "#FFDB58", "category": "Earth"},
    {"name": "Rust", "hex": "#B7410E", "category": "Earth"},
    {"name": "Brown", "hex": "#964B00", "category": "Earth"},
    {"name": "Forest Green", "hex": "#228B22", "category": "Earth"},
    
    # Soft/Pastel Tones
    {"name": "Dusty Rose", "hex": "#DCAE96", "category": "Soft"},
    {"name": "Lavender", "hex": "#E6E6FA", "category": "Soft"},
    {"name": "Soft Blue", "hex": "#ADD8E6", "category": "Soft"},
    {"name": "Mint", "hex": "#98FF98", "category": "Soft"},
    {"name": "Peach", "hex": "#FFDAB9", "category": "Soft"},
    {"name": "Light Yellow", "hex": "#FFFFE0", "category": "Soft"},
    
    # Vibrant
    {"name": "Bright Red", "hex": "#FF0000", "category": "Vibrant"},
    {"name": "Hot Pink", "hex": "#FF69B4", "category": "Vibrant"},
    {"name": "Orange", "hex": "#FFA500", "category": "Vibrant"},
    {"name": "Cyan", "hex": "#00FFFF", "category": "Vibrant"},
    {"name": "Lime", "hex": "#00FF00", "category": "Vibrant"}
]

# ===== COLOR HELPERS =====
def hex_to_rgb(hex_color):
    """Convert hex to RGB tuple"""
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))

def rgb_to_lab(rgb):
    """Convert RGB to LAB color space for perceptual color distance"""
    r, g, b = [x / 255.0 for x in rgb]
    
    # Linearize RGB
    r = r / 12.92 if r <= 0.04045 else ((r + 0.055) / 1.055) ** 2.4
    g = g / 12.92 if g <= 0.04045 else ((g + 0.055) / 1.055) ** 2.4
    b = b / 12.92 if b <= 0.04045 else ((b + 0.055) / 1.055) ** 2.4
    
    # Convert to XYZ
    x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375
    y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750
    z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041
    
    # Normalize for D65
    x, y, z = x / 0.95047, y / 1.0, z / 1.08883
    
    # XYZ to Lab
    def f(t):
        return t ** (1/3) if t > 0.008856 else (7.787 * t) + (16/116)
    
    L = 116 * f(y) - 16
    a = 500 * (f(x) - f(y))
    b_val = 200 * (f(y) - f(z))
    
    return L, a, b_val

def color_distance_lab(color1_hex, color2_hex):
    """Calculate Delta E (CIE76)"""
    lab1 = rgb_to_lab(hex_to_rgb(color1_hex))
    lab2 = rgb_to_lab(hex_to_rgb(color2_hex))
    return ((lab1[0] - lab2[0])**2 + (lab1[1] - lab2[1])**2 + (lab1[2] - lab2[2])**2)**0.5

def calculate_contrast_ratio(skin_hex, color_hex):
    """Calculate luminance contrast ratio"""
    def luminance(hex_c):
        r, g, b = [x / 255.0 for x in hex_to_rgb(hex_c)]
        def adjust(c):
            return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
        return 0.2126 * adjust(r) + 0.7152 * adjust(g) + 0.0722 * adjust(b)
    
    l1 = luminance(skin_hex)
    l2 = luminance(color_hex)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)

# ===== SEASON AND UNDERTONE ANALYSIS =====
def determine_season(skin_hex):
    """
    Determine basic seasonal palette (Spring/Summer/Autumn/Winter)
    based on skin properties.
    """
    rgb = hex_to_rgb(skin_hex)
    r, g, b = [x/255.0 for x in rgb]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    L, a, b_lab = rgb_to_lab(hex_to_rgb(skin_hex))
    
    # 1. Determine Undertone
    # High b_lab usually indicates warm (yellow/gold)
    # Lower b_lab or higher a_lab indicates cool (pink/blue)
    if b_lab > 15: # Generally yellow-ish
        undertone = "Warm"
        undertone_type = "Yellow/Golden"
    else:
        undertone = "Cool"
        undertone_type = "Pink/Blue"
        
    # 2. Determine Value (Light vs Dark)
    # L from Lab is lightness (0-100)
    is_light = L > 60
    
    # 3. Determine Chroma (Bright vs Muted) - simplified
    # Saturation is a proxy for chroma here
    is_bright = s > 0.35 
    
    # Season Logic
    if undertone == "Warm":
        if is_light:
            if is_bright: season = "Spring"  # Warm + Light + Bright
            else: season = "Autumn" # Muted/Soft Autumn fallback (often Autumn is dark, but Soft Autumn exists)
        else:
            season = "Autumn" # Warm + Dark
    else: # Cool
        if is_light:
            season = "Summer" # Cool + Light
        else:
            season = "Winter" # Cool + Dark
            
    # Refinements
    if season == "Autumn" and is_bright: season = "Spring" # Bright Warm is Spring
    if season == "Summer" and not is_light: season = "Winter" # Dark Cool is Winter

    return {
        "season": season,
        "undertone": undertone,
        "undertone_details": undertone_type,
        "properties": {"L": round(L, 1), "a": round(a, 1), "b": round(b_lab, 1), "sat": round(s, 2)}
    }

def calculate_dynamic_score(skin_hex, color_hex, skin_props):
    """
    Calculate compatibility score (0-100) dynamically.
    """
    score = 0
    
    # Properties
    skin_undertone = skin_props['undertone']
    
    # Color properties
    c_rgb = hex_to_rgb(color_hex)
    c_h, c_s, c_v = colorsys.rgb_to_hsv(c_rgb[0]/255, c_rgb[1]/255, c_rgb[2]/255)
    c_L, c_a, c_b = rgb_to_lab(c_rgb)
    
    # 1. Undertone Match (30 pts)
    # Estimate color temp: Orange/Yellow/Red-Orange -> Warm, Blue/Purple/Green-Blue -> Cool
    # Hue degree: 0-360. Red=0, Yel=60, Grn=120, Cyn=180, Blu=240, Mag=300
    is_color_warm = (c_h * 360 <= 60) or (c_h * 360 >= 330) or (60 < c_h * 360 < 150) # Very rough
    # Better: use 'b' from Lab. +b is yellow (warm), -b is blue (cool)
    is_color_warm_lab = c_b > 0 
    
    is_skin_warm = (skin_undertone == "Warm")
    
    if is_skin_warm == is_color_warm_lab:
        score += 30
    else:
        score += 10 # Not a total mismatch (contrast can be good)
        
    # 2. Contrast (25 pts)
    contrast = calculate_contrast_ratio(skin_hex, color_hex)
    if 2.5 <= contrast <= 9.0:
        score += 25
    elif contrast < 2.0:
        score += 5 # Too low
    else:
        score += 15 # OK
        
    # 3. Harmony / Wash-out (25 pts)
    dist = color_distance_lab(skin_hex, color_hex)
    if dist < 15: # Too close to skin color
        score -= 20 # Penalty!
    elif 15 <= dist < 30:
        score += 10
    else:
        score += 25 # Good separation
        
    # 4. Saturation Harmony (20 pts)
    # We like high saturation for Winter/Spring, lower for Summer/Autumn?
    # Simplified: Avoid extremely low saturation if not intentional
    if c_s > 0.1:
        score += 20
    else:
        score += 10
        
    return min(100, max(0, score))

def get_recommendation_with_scores(skin_label_ignored, skin_hex_override=None):
    """
    Generate dynamic recommendations.
    Arguments:
    - skin_label_ignored: kept for backward compatibility signature, not used.
    - skin_hex_override: actual skin hex code to use.
    """
    # If generic call (no hex), fallback to some default map? 
    # But new app flow always passes usage, we'll fix call site.
    if not skin_hex_override: 
        # Fallback to approx if needed
        return get_recommendation_static_fallback(skin_label_ignored)
        
    skin_analysis = determine_season(skin_hex_override)
    season = skin_analysis['season']
    undertone = skin_analysis['undertone']
    
    scored_candidates = []
    
    for cand in CANDIDATE_COLORS:
        score = calculate_dynamic_score(skin_hex_override, cand['hex'], skin_analysis)
        
        # Calculate details for frontend
        score_data = {
           'undertone_match': 30 if score > 70 else 10, # Simplified for UI
           'contrast': int(calculate_contrast_ratio(skin_hex_override, cand['hex']) * 10),
           'harmony': int(color_distance_lab(skin_hex_override, cand['hex']))
        }
        
        reason = f"Good contrast and {undertone} harmony" if score > 70 else "Potential clash or low contrast"
        
        scored_candidates.append({
            "name": cand['name'],
            "hex": cand['hex'],
            "score": score,
            "stars": max(1, min(5, round(score / 20))),
            "reason": reason,
            "score_details": score_data
        })
        
    # Sort
    scored_candidates.sort(key=lambda x: x['score'], reverse=True)
    
    good_colors = scored_candidates[:8]
    avoid_colors = scored_candidates[-6:]
    
    # Theory text
    theory_map = {
        "Spring": "Your warm and clear complexion shines in bright, warm colors like coral, turquoise, and golden yellow.",
        "Autumn": "Your warm and muted tones look best in rich, earthy colors like olive, rust, and mustard.",
        "Summer": "Your cool and soft complexion is complemented by pastels, soft blues, and mauves.",
        "Winter": "Your cool and deep complexion needs high contrast or bold colors like black, white, and jewel tones."
    }
    
    return {
        "undertone": f"{undertone} ({skin_analysis['undertone_details']})",
        "season": season,
        "description": theory_map.get(season, ""),
        "theory": f"Based on {season} Palette (Seasonal Color Analysis)",
        "source": "Dynamic Analysis (HSV/Lab Space)",
        "good": good_colors,
        "avoid": avoid_colors
    }

def get_recommendation_static_fallback(skin_label):
    """Old static fallback just in case"""
    # ... minimal fallback or empty return to prevent crash explicitly
    return {
        "undertone": "Unknown",
        "season": "Unknown", 
        "good": [], "avoid": []
    }

def draw_recommendations(img, results, x, y, w, h):
    """Draw color recommendations on the image"""
    if not results:
        return img
        
    recommendations = results.get('recommendation', {}).get('good', [])
    if not recommendations:
        return img
    
    # Settings for bubbles
    bubble_radius = 20
    padding = 10
    start_x = x + w + 20  # Start to the right of the face
    start_y = y
    
    # If off screen to the right, draw on left
    if start_x + (bubble_radius * 2 + padding) > img.shape[1]:
        start_x = x - 60
        
    # Draw background panel
    panel_h = (len(recommendations[:5]) * (bubble_radius * 2 + padding)) + 40
    cv2.rectangle(img, (start_x - 10, start_y - 10), 
                  (start_x + 50, start_y + panel_h), (255, 255, 255), -1)
    cv2.rectangle(img, (start_x - 10, start_y - 10), 
                  (start_x + 50, start_y + panel_h), (0, 0, 0), 1)

    cv2.putText(img, "Rec:", (start_x - 5, start_y + 10), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0,0,0), 1)

    current_y = start_y + 35
    for rec in recommendations[:5]:  # Show top 5
        color_hex = rec['hex']
        rgb = hex_to_rgb(color_hex)
        bgr = (rgb[2], rgb[1], rgb[0])  # OpenCV uses BGR
        
        # Draw circle
        cv2.circle(img, (start_x + 20, current_y), bubble_radius, bgr, -1)
        cv2.circle(img, (start_x + 20, current_y), bubble_radius, (200, 200, 200), 1)
        
        current_y += (bubble_radius * 2 + padding)
        
    return img

def analyze_image(img_bgr, use_multi_region=True, use_clahe=True, use_white_balance=True):
    """Fungsi utama untuk analisis gambar"""
    global yolo_model, skin_model
    load_models()
    
    MAX_FACES = 2  # Maksimal wajah yang bisa dideteksi
    
    results = []
    annotated = img_bgr.copy()
    
    # Detect faces
    detections = yolo_model(img_bgr, verbose=False)
    
    # Count valid faces first
    valid_faces = []
    for r in detections:
        for box in r.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            w_box, h_box = x2 - x1, y2 - y1
            if w_box >= MIN_FACE_SIZE and h_box >= MIN_FACE_SIZE:
                valid_faces.append(box)
    
    # Check if too many faces
    if len(valid_faces) > MAX_FACES:
        return {
            'error': True,
            'message': f'Terdeteksi {len(valid_faces)} wajah. Sistem hanya dapat mendeteksi maksimal {MAX_FACES} orang.',
            'face_count': len(valid_faces)
        }
    
    for r in detections:
        for box in r.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            conf = float(box.conf[0])
            
            # Size check
            w_box, h_box = x2 - x1, y2 - y1
            if w_box < MIN_FACE_SIZE or h_box < MIN_FACE_SIZE:
                continue
            
            # Smart crop
            crop_x1, crop_y1, crop_x2, crop_y2 = smart_crop_face(x1, y1, x2, y2)
            h, w = img_bgr.shape[:2]
            crop_x1, crop_y1 = max(0, crop_x1), max(0, crop_y1)
            crop_x2, crop_y2 = min(w, crop_x2), min(h, crop_y2)
            
            face_center = img_bgr[crop_y1:crop_y2, crop_x1:crop_x2]
            if face_center.size == 0:
                continue
            
            # Brightness check
            is_bright_ok, brightness, bright_msg = check_brightness(face_center)
            
            # Skin visibility check
            mask = create_skin_mask(face_center)
            skin_ratio = cv2.countNonZero(mask) / (mask.size + 1e-5)
            
            # Generate skin mask visualization (colored overlay)
            mask_colored = np.zeros_like(face_center)
            mask_colored[mask > 0] = [0, 255, 0]  # Green for detected skin
            mask_overlay = cv2.addWeighted(face_center, 0.7, mask_colored, 0.3, 0)
            _, mask_buffer = cv2.imencode('.jpg', mask_overlay)
            skin_mask_base64 = base64.b64encode(mask_buffer).decode('utf-8')
            
            # Validation details
            is_valid = is_bright_ok and skin_ratio >= SKIN_RATIO_MIN
            validation_details = {
                'brightness_value': round(brightness, 1),
                'brightness_status': bright_msg,
                'brightness_ok': is_bright_ok,
                'skin_ratio_percent': round(skin_ratio * 100, 1),
                'skin_ratio_ok': skin_ratio >= SKIN_RATIO_MIN,
                'is_valid': is_valid
            }
            
            # Prediction
            if use_multi_region:
                regions, _ = get_multi_region_crops(img_bgr, x1, y1, x2, y2)
                if regions:
                    skin_label, skin_conf, _ = ensemble_predict(regions, use_clahe, use_white_balance)
                else:
                    skin_label, skin_conf = "unknown", 0.0
            else:
                processed = face_center.copy()
                if use_white_balance:
                    processed = correct_white_balance(processed)
                if use_clahe:
                    processed = apply_clahe(processed)
                
                resized = cv2.resize(processed, (224, 224))
                rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32)
                img_array = np.expand_dims(preprocess_input(rgb), axis=0)
                pred = skin_model.predict(img_array, verbose=0)
                idx = np.argmax(pred)
                skin_label = LABELS[idx]
                skin_conf = float(pred[0][idx])
            
            # Draw annotations
            color = (0, 255, 0) if is_bright_ok and skin_ratio >= SKIN_RATIO_MIN else (0, 0, 255)
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 3)
            cv2.rectangle(annotated, (crop_x1, crop_y1), (crop_x2, crop_y2), (255, 0, 0), 2)
            
            label_text = f"{skin_label.upper()} ({skin_conf:.0%})"
            cv2.putText(annotated, label_text, (x1, y1-10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, color, 2)
            
            skin_info = extract_skin_color(face_center)
            skin_hex = skin_info["hex"]

            rec_result = get_recommendation_with_scores(
                skin_label,
                skin_hex_override=skin_hex
            )
            best_color = rec_result["good"][0]["hex"] if rec_result.get("good") else "#000000"

            # Segment & recolor clothes (Smart Try-On)
            # Try catch to avoid crashing analysis if segmentation fails
            try:
                clothing_mask = segment_clothes_top_only(img_bgr, [x1, y1, x2, y2])
                if clothing_mask is not None:
                     annotated = recolor_clothes_smart(annotated, clothing_mask, best_color)
            except Exception as e:
                print(f"Auto-recolor failed: {e}")

            results.append({
                'skin_tone': skin_label,
                'confidence': skin_conf,
                'brightness': brightness,
                'skin_ratio': skin_ratio,
                'skin_color': skin_info,
                'recommended_cloth_color': best_color,
                'recommendation': rec_result
            })

            # Save to database
            # save_scan_result(results[-1])  # Removed: using new DB structure via api_analyze
            
            # Draw color recommendations
            annotated = draw_recommendations(annotated, results[-1], int(x1), int(y1), int(w_box), int(h_box))
    
    # Encode annotated image
    _, buffer = cv2.imencode('.jpg', annotated)
    img_base64 = base64.b64encode(buffer).decode('utf-8')
    
    return results, img_base64

# ===== ROUTES =====
@app.route('/')
def index():
    return "<h1>Skin Tone AI Backend is Running</h1><p>Please use the Frontend at <a href='http://localhost:5173'>http://localhost:5173</a></p>"

@app.route('/api/analyze', methods=['POST'])
def api_analyze():
    try:
        if 'image' in request.files:
            # File upload
            file = request.files['image']
            img_bytes = file.read()
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        elif 'image_base64' in request.json:
            # Base64 from webcam
            img_data = request.json['image_base64']
            img_data = img_data.split(',')[1] if ',' in img_data else img_data
            img_bytes = base64.b64decode(img_data)
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        else:
            return jsonify({'error': 'No image provided'}), 400
            
        if img is None:
            return jsonify({'error': 'Failed to decode image. Ensure it is a valid format (JPG/PNG). HEIC may not be supported.'}), 400
        
        out = analyze_image(img)

        if isinstance(out, dict) and out.get("error"):
            return jsonify(out), 400

        results, annotated_base64 = out
        
        source = "upload" if "image" in request.files else "webcam"

        # simpan session (optional simpan base64 original + annotated)
        original_b64 = request.json.get("image_base64") if request.is_json else None
        annotated_data_url = f"data:image/jpeg;base64,{annotated_base64}"

        session_id = save_analysis_session(
            source=source,
            original_b64=original_b64,
            annotated_b64=annotated_data_url
        )

        # simpan tiap face + colors
        for face in results:
            face_id = save_detected_face(session_id, face, bbox=None)  # bbox kalau kamu mau simpan: [x1,y1,x2,y2]
            face['face_id'] = face_id # Inject face_id back to results
            if face_id and face.get("recommendation"):
                save_color_recommendations(face_id, face["recommendation"])

        return jsonify({
            "success": True,
            "session_id": session_id,
            "results": results,
            "annotated_image": annotated_data_url
        })
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("Loading models...")
    load_models()
    print("Initializing database...")
    init_db()
    print("Models loaded! Starting server...")
    print("Models loaded! Starting server...")
    app.run(debug=True, host='0.0.0.0', port=5001)
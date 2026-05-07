
import os
import tensorflow as tf
import numpy as np
import cv2

BASE_PATH = os.path.dirname(os.path.abspath(__file__))
skin_path = os.path.join(BASE_PATH, "Skin_Tone_Model_v3.h5")

print(f"Checking model at: {skin_path}")
if not os.path.exists(skin_path):
    print("❌ File not found!")
    exit(1)

try:
    print("Loading model...")
    model = tf.keras.models.load_model(skin_path, compile=False)
    print("✅ Model loaded successfully!")
    
    # Create dummy input (1, 224, 224, 3)
    dummy_input = np.random.rand(1, 224, 224, 3).astype(np.float32)
    print("Running dummy prediction...")
    prediction = model.predict(dummy_input)
    print("Prediction shape:", prediction.shape)
    print("Prediction result:", prediction)
    
except Exception as e:
    print("❌ Error:", e)

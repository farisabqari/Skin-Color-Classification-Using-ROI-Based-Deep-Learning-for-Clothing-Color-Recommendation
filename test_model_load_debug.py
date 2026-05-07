
import sys
import os

# Add backend directory to sys.path so we can import app
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from app import load_models

print("--- STARTING MODEL LOAD TEST ---")
try:
    yolo, skin, clothing = load_models()
    print("--- MODEL LOAD TEST COMPLETED ---")
    if skin:
        print(f"Skin Model Input Shape: {skin.input_shape}")
    else:
        print("Skin Model is None")
except Exception as e:
    print(f"--- MODEL LOAD TEST FAILED: {e} ---")

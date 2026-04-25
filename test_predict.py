import requests
import json
import time

# We need the FastAPI server to be running.
# Let's run it in the background if it's not already.
# Oh wait, we can just call analyze_audio directly!
import sys
import os

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(PROJECT_ROOT, "ML_model"))

from predict import analyze_audio
from train import extract_mfcc_features

# Let's run analyze_audio on the test_wav.wav file
file_path = os.path.join(PROJECT_ROOT, "test_wav.wav")

os.chdir(os.path.join(PROJECT_ROOT, "ML_model"))
try:
    result = analyze_audio(file_path)
    print("Result:", json.dumps(result, indent=2))
except Exception as e:
    print("Exception calling analyze_audio:", e)

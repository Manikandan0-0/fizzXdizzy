import os
import math
from train import extract_mfcc_features
import joblib


def analyze_audio(input_audio_path):
    """
    Analyze a WAV file and return a structured dict:
      {label, confidence, raw_decision_value, message}
    Loaded model: model.pkl  |  Scaler: scaler.pkl
    """
    svm_classifier = joblib.load("model.pkl")
    scaler = joblib.load("scaler.pkl")

    if not os.path.exists(input_audio_path):
        return {
            "label": "error", "confidence": 0.0,
            "raw_decision_value": 0.0,
            "message": "Error: The specified file does not exist.",
        }

    if not input_audio_path.lower().endswith(".wav"):
        return {
            "label": "error", "confidence": 0.0,
            "raw_decision_value": 0.0,
            "message": "Error: The specified file is not a .wav file.",
        }

    mfcc_features = extract_mfcc_features(input_audio_path)

    if mfcc_features is None:
        return {
            "label": "error", "confidence": 0.0,
            "raw_decision_value": 0.0,
            "message": "Error: Unable to process the input audio.",
        }

    mfcc_features_scaled = scaler.transform(mfcc_features.reshape(1, -1))
    prediction = svm_classifier.predict(mfcc_features_scaled)

    # Raw SVM margin: negative → real (class 0), positive → fake (class 1)
    try:
        raw_decision_value = float(svm_classifier.decision_function(mfcc_features_scaled)[0])
    except Exception:
        raw_decision_value = 0.0

    # Sigmoid confidence from margin distance — 0.5 at boundary, grows toward 1.0
    confidence = 1.0 / (1.0 + math.exp(-abs(raw_decision_value)))
    confidence = round(max(0.50, min(0.999, confidence)), 4)

    if prediction[0] == 1 or raw_decision_value > 0.0:
        label = "fake"
        message = "The input audio is classified as fake."
    else:
        label = "real"
        message = "The input audio is classified as real."

    print(
        f"[predict.py] label={label}, prediction={prediction[0]}, "
        f"raw_decision_value={raw_decision_value:.4f}, confidence={confidence:.4f}"
    )

    return {
        "label": label,
        "confidence": confidence,
        "raw_decision_value": round(raw_decision_value, 6),
        "message": message,
    }


if __name__ == "__main__":
    user_input_file = input("Enter the path of the .wav file to analyze: ")
    result = analyze_audio(user_input_file)
    print(result["message"])
    print(f"Label: {result['label']} | Confidence: {result['confidence']:.1%} | Score: {result['raw_decision_value']}")
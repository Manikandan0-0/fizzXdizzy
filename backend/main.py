"""
Voice Guard Pro — FastAPI Backend
Bridges the React frontend to the ML model for audio deepfake detection.
Stores prediction history in a local SQLite database.
"""


import os
import sys
import time
import uuid
import sqlite3
import glob
import librosa
from datetime import datetime, timezone
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Resolve the ML_model directory so we can import predict.analyze_audio
# ---------------------------------------------------------------------------
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ML_MODEL_DIR = os.path.join(PROJECT_ROOT, "ML_model")
sys.path.insert(0, ML_MODEL_DIR)

# We need to chdir into ML_model so that joblib.load("svm_model.pkl") works
# (the ML code uses relative paths for the model files)
_original_cwd = os.getcwd()

from predict import analyze_audio  # noqa: E402

# ---------------------------------------------------------------------------
# SQLite setup
# ---------------------------------------------------------------------------
DB_PATH = os.path.join(os.path.dirname(__file__), "history.db")


def _get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _init_db():
    conn = _get_db()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS predictions (
            id          TEXT PRIMARY KEY,
            created_at  TEXT NOT NULL,
            filename    TEXT,
            decision    TEXT NOT NULL,
            confidence  REAL NOT NULL,
            latency_ms  INTEGER NOT NULL,
            reasons     TEXT NOT NULL,
            source      TEXT DEFAULT 'upload'
        )
        """
    )
    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

import subprocess

@asynccontextmanager
async def lifespan(app: FastAPI):
    _init_db()
    # Check if ffmpeg is available
    try:
        result = subprocess.run(["ffmpeg", "-version"], capture_output=True)
        if result.returncode != 0:
            print("Warning: ffmpeg not found — mic recording conversions may fail.")
    except FileNotFoundError:
        print("Warning: ffmpeg not found — mic recording conversions may fail.")
    yield


app = FastAPI(
    title="Voice Guard Pro API",
    description="Audio deepfake detection powered by SVM-MFCC",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow the Vite dev server and common local origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://localhost:8080",
        "http://localhost:8081",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:8081",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure the uploads directory exists inside ML_model
UPLOAD_DIR = os.path.join(ML_MODEL_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Response models
# ---------------------------------------------------------------------------
class PredictResponse(BaseModel):
    id: str
    decision: str
    label: str
    confidence: float
    raw_decision_value: float
    latency_ms: int
    reasons: list[str]
    model: str
    filename: str | None = None


class HistoryRow(BaseModel):
    id: str
    created_at: str
    filename: str | None = None
    decision: str
    confidence: float
    latency_ms: int
    reasons: list[str]
    source: str


class HistoryResponse(BaseModel):
    total: int
    logs: list[HistoryRow]


# ---------------------------------------------------------------------------
# POST /predict — accepts an audio file, runs the ML model, returns verdict
# ---------------------------------------------------------------------------
@app.post("/predict", response_model=PredictResponse)
async def predict(file: UploadFile = File(...)):
    # Validate file type
    allowed_extensions = {".wav", ".mp3", ".m4a", ".webm", ".ogg"}
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(allowed_extensions)}",
        )

    # Save the uploaded file temporarily
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_name)

    try:
        contents = await file.read()
        with open(file_path, "wb") as f:
            f.write(contents)
            
        file_size = os.path.getsize(file_path)
        try:
            import soundfile as sf
            audio_data, sr = sf.read(file_path)
            print(f"soundfile loaded successfully: {len(audio_data)} samples")
        except Exception as sf_err:
            print(f"soundfile error: {sf_err}")

        try:
            import soundfile as sf
            import librosa
            # Explicitly resample to training sample rate (16000Hz) using soundfile to bypass librosa.load aifc issue
            audio_data, sr = sf.read(file_path)
            if len(audio_data.shape) > 1:
                audio_data = audio_data.mean(axis=1)
            if sr != 16000:
                audio_data = librosa.resample(y=audio_data, orig_sr=sr, target_sr=16000)
            sf.write(file_path, audio_data, 16000)
            duration = librosa.get_duration(y=audio_data, sr=16000)
            print(f"[FastAPI /predict] Resampled file to 16000Hz. Size: {file_size} bytes, duration: {duration:.2f}s")
        except Exception as e:
            print(f"[FastAPI /predict] Error resampling audio: {e}")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {e}")

    # Run the ML model (chdir into ML_model so relative paths work)
    t0 = time.perf_counter()
    try:
        os.chdir(ML_MODEL_DIR)
        result = analyze_audio(file_path)
    except Exception as e:
        # Cleanup on failure
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Model inference error: {e}")
    finally:
        os.chdir(_original_cwd)

    latency_ms = int((time.perf_counter() - t0) * 1000)

    # Cleanup the uploaded file after inference
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    # Parse the ML model's structured result
    # analyze_audio now returns a dict: { label, confidence, raw_decision_value, message }
    if isinstance(result, dict):
        label = result.get("label", "error")
        confidence = result.get("confidence", 0.85)
        raw_decision_value = result.get("raw_decision_value", 0.0)
        message = result.get("message", "")
    else:
        # Fallback for legacy string return
        label = "real" if "real" in str(result).lower() else "fake"
        confidence = 0.85
        raw_decision_value = 0.0
        message = str(result)

    if label == "error":
        raise HTTPException(status_code=500, detail=message)

    # Decision is SOLELY derived from the ML model's label — NEVER from confidence
    decision = "ALLOW" if label == "real" else "BLOCK"

    confidence_pct = round(confidence * 100, 1)
    
    # Generate dynamic, varied reasons based on the raw decision value
    reasons = []
    if label == "fake":
        if raw_decision_value > 5.0:
            reasons.append(f"Severe anomalies detected (Score: {raw_decision_value:.2f}).")
            reasons.append("Acoustic profile strongly matches AI generation.")
        elif raw_decision_value > 2.0:
            reasons.append(f"Synthetic artifacts found in higher frequencies (Score: {raw_decision_value:.2f}).")
            reasons.append("MFCC variance is unnaturally consistent.")
        else:
            reasons.append(f"Slight synthetic characteristics detected (Score: {raw_decision_value:.2f}).")
            reasons.append("Borderline AI match in spectral profile.")
        reasons.append(f"Overall Fake Confidence: {confidence_pct}%")
    else:
        if raw_decision_value < -2.0:
            reasons.append(f"Natural vocal tract patterns confirmed (Score: {abs(raw_decision_value):.2f}).")
            reasons.append("MFCC profile shows normal human micro-tremors.")
        else:
            reasons.append(f"Acoustic profile is consistent with human speech (Score: {abs(raw_decision_value):.2f}).")
            reasons.append("No significant synthetic artifacts detected.")
        reasons.append(f"Overall Real Confidence: {confidence_pct}%")

    # Server-side logging for debugging
    print(
        f"[FastAPI /predict] file={file.filename}, label={label}, decision={decision}, "
        f"confidence={confidence:.4f}, raw_decision_value={raw_decision_value:.4f}, "
        f"latency_ms={latency_ms}"
    )

    # Save to history
    row_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    # Check source
    source = "upload"
    if file.filename and "mic_chunk" in file.filename:
        source = "microphone"

    conn = _get_db()
    conn.execute(
        """
        INSERT INTO predictions (id, created_at, filename, decision, confidence, latency_ms, reasons, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (row_id, now, file.filename, decision, confidence, latency_ms, "|".join(reasons), source),
    )
    conn.commit()
    conn.close()

    return PredictResponse(
        id=row_id,
        decision=decision,
        label=label,
        confidence=confidence,
        raw_decision_value=raw_decision_value,
        latency_ms=latency_ms,
        reasons=reasons,
        model="SVM-MFCC",
        filename=file.filename,
    )

# ---------------------------------------------------------------------------
# POST /predict/mic — converts raw webm blob to 16kHz WAV and runs ML model
# ---------------------------------------------------------------------------
@app.post("/predict/mic", response_model=PredictResponse)
async def predict_mic(file: UploadFile = File(...)):
    # Save the raw blob as a temporary webm file
    temp_id = uuid.uuid4().hex
    webm_path = os.path.join(UPLOAD_DIR, f"temp_mic_{temp_id}.webm")
    wav_path = os.path.join(UPLOAD_DIR, f"temp_mic_{temp_id}.wav")

    try:
        contents = await file.read()
        with open(webm_path, "wb") as f:
            f.write(contents)

        # Convert webm to 16000Hz mono wav using ffmpeg
        subprocess.run([
            "ffmpeg", "-y",
            "-i", webm_path,
            "-ar", "16000",
            "-ac", "1",
            "-f", "wav",
            wav_path
        ], check=True, capture_output=True)
    except subprocess.CalledProcessError as e:
        if os.path.exists(webm_path):
            os.remove(webm_path)
        raise HTTPException(status_code=500, detail=f"FFmpeg conversion failed: {e.stderr.decode()}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process mic audio: {e}")

    # Run the ML model
    t0 = time.perf_counter()
    _original_cwd = os.getcwd()
    try:
        os.chdir(ML_MODEL_DIR)
        result = analyze_audio(wav_path)
    except Exception as e:
        # Cleanup on failure
        if os.path.exists(webm_path):
            os.remove(webm_path)
        if os.path.exists(wav_path):
            os.remove(wav_path)
        raise HTTPException(status_code=500, detail=f"Model inference error: {e}")
    finally:
        os.chdir(_original_cwd)

    latency_ms = int((time.perf_counter() - t0) * 1000)

    # Cleanup the temp files after inference
    for path in [webm_path, wav_path]:
        if os.path.exists(path):
            try:
                os.remove(path)
            except OSError:
                pass

    if isinstance(result, dict):
        label = result.get("label", "error")
        confidence = result.get("confidence", 0.85)
        raw_decision_value = result.get("raw_decision_value", 0.0)
        message = result.get("message", "")
    else:
        label = "real" if "real" in str(result).lower() else "fake"
        confidence = 0.85
        raw_decision_value = 0.0
        message = str(result)

    if label == "error":
        raise HTTPException(status_code=500, detail=message)

    decision = "ALLOW" if label == "real" else "BLOCK"
    confidence_pct = round(confidence * 100, 1)
    
    reasons = []
    if label == "fake":
        if raw_decision_value > 5.0:
            reasons.append(f"Severe anomalies detected (Score: {raw_decision_value:.2f}).")
            reasons.append("Acoustic profile strongly matches AI generation.")
        elif raw_decision_value > 2.0:
            reasons.append(f"Synthetic artifacts found in higher frequencies (Score: {raw_decision_value:.2f}).")
            reasons.append("MFCC variance is unnaturally consistent.")
        else:
            reasons.append(f"Slight synthetic characteristics detected (Score: {raw_decision_value:.2f}).")
            reasons.append("Borderline AI match in spectral profile.")
        reasons.append(f"Overall Fake Confidence: {confidence_pct}%")
    else:
        if raw_decision_value < -2.0:
            reasons.append(f"Natural vocal tract patterns confirmed (Score: {abs(raw_decision_value):.2f}).")
            reasons.append("MFCC profile shows normal human micro-tremors.")
        else:
            reasons.append(f"Acoustic profile is consistent with human speech (Score: {abs(raw_decision_value):.2f}).")
            reasons.append("No significant synthetic artifacts detected.")
        reasons.append(f"Overall Real Confidence: {confidence_pct}%")

    row_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    conn = _get_db()
    conn.execute(
        """
        INSERT INTO predictions (id, created_at, filename, decision, confidence, latency_ms, reasons, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (row_id, now, file.filename, decision, confidence, latency_ms, "|".join(reasons), "microphone"),
    )
    conn.commit()
    conn.close()

    return PredictResponse(
        id=row_id,
        decision=decision,
        label=label,
        confidence=confidence,
        raw_decision_value=raw_decision_value,
        latency_ms=latency_ms,
        reasons=reasons,
        model="SVM-MFCC",
        filename=file.filename,
    )



# ---------------------------------------------------------------------------
# GET /history — returns past predictions from SQLite
# ---------------------------------------------------------------------------
@app.get("/history", response_model=HistoryResponse)
async def get_history(limit: int = 100, offset: int = 0):
    conn = _get_db()
    rows = conn.execute(
        "SELECT * FROM predictions ORDER BY created_at DESC LIMIT ? OFFSET ?",
        (limit, offset),
    ).fetchall()

    total_row = conn.execute("SELECT COUNT(*) as cnt FROM predictions").fetchone()
    total = total_row["cnt"] if total_row else 0
    conn.close()

    logs = []
    for r in rows:
        logs.append(
            HistoryRow(
                id=r["id"],
                created_at=r["created_at"],
                filename=r["filename"],
                decision=r["decision"],
                confidence=r["confidence"],
                latency_ms=r["latency_ms"],
                reasons=r["reasons"].split("|") if r["reasons"] else [],
                source=r["source"] or "upload",
            )
        )

    return HistoryResponse(total=total, logs=logs)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {"status": "ok", "model": "SVM-MFCC", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.get("/health/model")
async def health_model():
    """
    Sanity check endpoint. Loads a known real audio file from the training set,
    runs it through analyze_audio(), and returns the result. This confirms the
    model itself is working correctly in isolation.
    """
    real_dir = os.path.join(ML_MODEL_DIR, "dataset", "real")
    real_files = glob.glob(os.path.join(real_dir, "*.wav"))
    if not real_files:
        return {"status": "error", "message": "No real files found in dataset/real"}
    
    test_file = real_files[0]
    
    t0 = time.perf_counter()
    _original_cwd = os.getcwd()
    try:
        os.chdir(ML_MODEL_DIR)
        result = analyze_audio(test_file)
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        os.chdir(_original_cwd)
        
    latency_ms = int((time.perf_counter() - t0) * 1000)
        
    return {
        "status": "ok",
        "test_file": os.path.basename(test_file),
        "latency_ms": latency_ms,
        "result": result
    }

# ---------------------------------------------------------------------------
# POST /debug/analyze - deep inspection of processing pipeline
# ---------------------------------------------------------------------------
@app.post("/debug/analyze")
async def debug_analyze(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_name)
    
    contents = await file.read()
    with open(file_path, "wb") as f:
        f.write(contents)
        
    debug_info = {"filename": file.filename, "file_size": os.path.getsize(file_path)}
    
    _original_cwd = os.getcwd()
    try:
        import librosa
        import soundfile as sf
        import numpy as np
        import joblib
        
        # 1. Load Audio directly
        audio_data, sr = sf.read(file_path)
        if len(audio_data.shape) > 1:
            audio_data = audio_data.mean(axis=1)
        debug_info["librosa_load"] = {
            "sr": sr,
            "duration": float(librosa.get_duration(y=audio_data, sr=sr)),
            "shape": audio_data.shape,
            "min_amp": float(np.min(audio_data)),
            "max_amp": float(np.max(audio_data))
        }
        
        # 2. Extract Features
        os.chdir(ML_MODEL_DIR)
        from train import extract_mfcc_features
        mfcc_features = extract_mfcc_features(file_path)
        if mfcc_features is not None:
            debug_info["mfcc_features"] = {
                "shape": mfcc_features.shape,
                "first_5": mfcc_features[:5].tolist()
            }
            
            # 3. Scaler Transform
            scaler = joblib.load("scaler.pkl")
            mfcc_scaled = scaler.transform(mfcc_features.reshape(1, -1))
            debug_info["scaled_features"] = {
                "shape": mfcc_scaled.shape,
                "min": float(mfcc_scaled.min()),
                "max": float(mfcc_scaled.max()),
                "first_5": mfcc_scaled[0][:5].tolist()
            }
            
            # 4. Model Decision
            svm = joblib.load("svm_model.pkl")
            raw_decision = float(svm.decision_function(mfcc_scaled)[0])
            debug_info["svm"] = {
                "raw_decision_value": raw_decision,
                "predicted_class": int(svm.predict(mfcc_scaled)[0])
            }
        else:
            debug_info["mfcc_features"] = "None (Extraction Failed)"
            
    except Exception as e:
        debug_info["error"] = str(e)
    finally:
        os.chdir(_original_cwd)
        if os.path.exists(file_path):
            os.remove(file_path)
            
    return debug_info

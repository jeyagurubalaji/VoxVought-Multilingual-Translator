"""
VoxVought Video Backend
Whisper transcription only (no TTS / voice generation)
"""

import gc
import os
import tempfile
import traceback
from pathlib import Path

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(title="VoxVought Video Backend")

raw_origins = (
    os.getenv("ALLOW_ORIGINS")
    or os.getenv("allow_origins")
    or "https://voxvought.vercel.app"
)
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
if not allowed_origins:
    allowed_origins = ["https://voxvought.vercel.app"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials="*" not in allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = None
MODEL_SIZE = os.getenv("WHISPER_MODEL", "tiny")
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "25"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
CHUNK_SIZE = 1024 * 1024  # 1 MB


def get_model():
    global model
    if model is None:
        from faster_whisper import WhisperModel
        print(f"Loading Whisper model: {MODEL_SIZE} ...")
        model = WhisperModel(
            MODEL_SIZE,
            device="cpu",
            compute_type="int8",
            cpu_threads=1,
            num_workers=1,
        )
        print("Model loaded.")
    return model


@app.get("/")
def root():
    return {"status": "ok", "model": MODEL_SIZE}


@app.get("/health")
def health():
    return {"status": "healthy", "model": MODEL_SIZE}


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...), language: str = Form(None)):
    if not file.filename:
        raise HTTPException(400, "No filename provided")

    suffix = Path(file.filename).suffix or ".mp4"
    tmp_path = None

    try:
        total_bytes = 0
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            while True:
                chunk = await file.read(CHUNK_SIZE)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        413,
                        f"File exceeds the {MAX_UPLOAD_MB} MB limit for free-tier processing. Please upload a smaller clip.",
                    )
                tmp.write(chunk)

        whisper = get_model()
        lang_arg = language if language and language not in ("auto", "null", "") else None

        segments, info = whisper.transcribe(
            tmp_path,
            language=lang_arg,
            beam_size=1,
            vad_filter=True,
            condition_on_previous_text=False,
        )

        full_text = []
        timed = []
        for seg in segments:
            t = seg.text.strip()
            if t:
                full_text.append(t)
                timed.append({
                    "start": round(seg.start, 2),
                    "end": round(seg.end, 2),
                    "text": t,
                })

        transcript = " ".join(full_text).strip()
        if not transcript:
            raise HTTPException(400, "No speech detected")

        return JSONResponse({
            "success": True,
            "language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration": round(info.duration, 2),
            "transcript": transcript,
            "segments": timed,
        })
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(500, f"Transcription failed: {str(e)}")
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except Exception:
                pass
        gc.collect()


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=True)
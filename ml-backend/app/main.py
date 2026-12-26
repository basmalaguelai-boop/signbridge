"""SignBridge ASL inference service.

Endpoints
---------
GET  /health          ready / not ready, model name, vocabulary size. No auth.
POST /v1/recognize    one window of landmarks → signs with segments and confidence.
WS   /v1/stream       the same, continuously: frames in, provisional signs out.

The service reads landmark windows, never video. A reading therefore cannot leak
an image of the signer, and the app never has to upload a recording.

It answers honestly: with no weights in models/ it reports `ready: false` and
returns 503 rather than inventing a gloss.
"""

from __future__ import annotations

import hmac
import logging
import time
from collections import deque
from typing import List

import numpy as np
from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .decoder import decode_fingerspelling, segments
from .features import build_sequence, resample
from .model import Recognizer
from .schemas import FingerspellingRun, HealthResponse, RecognizeRequest, RecognizeResponse, SignPrediction

# The served graph has a fixed input length, so every window is resampled to it
# before inference and the segment indices are mapped back to real frames.
WINDOW_FRAMES = 96

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("signbridge.asl")

app = FastAPI(title="SignBridge ASL inference", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # the app calls this from the browser's server, not a browser origin
    allow_methods=["GET", "POST"],
    allow_headers=["authorization", "content-type"],
)

recognizer = Recognizer(settings.model_dir, device=settings.device).load()


def require_key(authorization: str | None = Header(default=None)) -> None:
    expected = settings.api_key
    if not expected:
        raise HTTPException(status_code=503, detail="ASL_API_KEY is not configured on this server")
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="missing bearer token")
    if not hmac.compare_digest(authorization[7:].strip(), expected):
        raise HTTPException(status_code=401, detail="invalid token")


def _map_indices(found, original_length: int):
    """Decoder indices live in the resampled window; put them back on real frames."""
    scale = (original_length - 1) / (WINDOW_FRAMES - 1) if original_length > 1 else 0.0
    for segment in found:
        segment.start = int(round(segment.start * scale))
        segment.end = int(round(segment.end * scale))
    return found


def _recognize(frames: List[dict], dominance: str) -> dict:
    started = time.perf_counter()

    sequence = build_sequence(frames, dominance=dominance)
    original_length = len(sequence)
    window = resample(sequence, WINDOW_FRAMES)

    probs = np.exp(recognizer.logits(window))
    found, unknown = segments(
        probs,
        recognizer.glosses,
        min_frames=settings.min_segment_frames,
        uncertain_below=settings.uncertain_below,
        unknown_below=settings.unknown_below,
    )
    _map_indices(found, original_length)

    spelled: List[FingerspellingRun] = []
    if not found:
        letter_probs = recognizer.letter_logits(window)
        if letter_probs is not None and recognizer.letters:
            runs = decode_fingerspelling(np.exp(letter_probs), recognizer.letters)
            text = "".join(run["letter"] for run in runs)
            if text:
                scale = (original_length - 1) / (WINDOW_FRAMES - 1) if original_length > 1 else 0.0
                spelled.append(
                    FingerspellingRun(
                        text=text,
                        confidence=round(float(np.mean([run["confidence"] for run in runs])), 4),
                        start=int(round(runs[0]["start"] * scale)),
                        end=int(round(runs[-1]["end"] * scale)),
                    )
                )

    return {
        "signs": [SignPrediction(**segment.as_dict()) for segment in found],
        "fingerspelling": spelled,
        "unknown": unknown,
        "latency_ms": int((time.perf_counter() - started) * 1000),
    }


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        ready=recognizer.ready,
        model=recognizer.name,
        vocabulary=len(recognizer.glosses),
        fingerspelling=bool(recognizer.letters),
        device=settings.device,
        reason=recognizer.reason,
    )


@app.post("/v1/recognize", response_model=RecognizeResponse, dependencies=[Depends(require_key)])
def recognize(request: RecognizeRequest) -> RecognizeResponse:
    if not recognizer.ready:
        raise HTTPException(status_code=503, detail=recognizer.reason or "model not ready")

    frames = [frame.model_dump() for frame in request.frames]
    if len(frames) < settings.min_frames:
        raise HTTPException(status_code=422, detail=f"need at least {settings.min_frames} frames")
    if len(frames) > settings.max_frames:
        frames = frames[-settings.max_frames :]

    try:
        result = _recognize(frames, request.dominance)
    except Exception as error:  # noqa: BLE001 - a failed window must not kill the worker
        log.exception("recognition failed")
        raise HTTPException(status_code=500, detail=f"recognition failed: {error}") from error

    return RecognizeResponse(ready=True, model=recognizer.name, **result)


@app.websocket("/v1/stream")
async def stream(websocket: WebSocket) -> None:
    """Continuous signing: the app pushes frames, the service answers with the
    reading for the rolling window. Provisional by design — the app decides when
    a sentence is finished."""
    await websocket.accept()

    if not settings.api_key:
        await websocket.close(code=1011, reason="ASL_API_KEY is not configured")
        return
    if not recognizer.ready:
        await websocket.close(code=1013, reason=recognizer.reason or "model not ready")
        return

    header = websocket.headers.get("authorization", "")
    if not header.startswith("Bearer ") or not hmac.compare_digest(header[7:].strip(), settings.api_key):
        await websocket.close(code=1008, reason="invalid token")
        return

    buffer: deque = deque(maxlen=settings.max_frames)

    try:
        while True:
            message = await websocket.receive_json()
            for frame in message.get("frames", []):
                buffer.append(frame)

            if len(buffer) < settings.min_frames:
                continue

            try:
                result = _recognize(list(buffer), message.get("dominance", "right"))
            except Exception as error:  # noqa: BLE001
                await websocket.send_json({"ready": True, "signs": [], "unknown": 0, "error": str(error)})
                continue

            await websocket.send_json(
                {
                    "ready": True,
                    "model": recognizer.name,
                    "signs": [sign.model_dump() for sign in result["signs"]],
                    "fingerspelling": [run.model_dump() for run in result["fingerspelling"]],
                    "unknown": result["unknown"],
                    "latency_ms": result["latency_ms"],
                    "window_frames": len(buffer),
                }
            )
    except WebSocketDisconnect:
        return
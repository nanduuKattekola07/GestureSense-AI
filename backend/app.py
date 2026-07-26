"""FastAPI entrypoint for the optional local backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional

from gesture import classify_gesture
from emotion import score_emotions
from sign_language import classify_sign
from virtual_mouse import pointer_from_landmarks, move_system_cursor

app = FastAPI(title="AI Gesture Emotion Interaction System", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://127.0.0.1:8080"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class LandmarkPayload(BaseModel):
    landmarks: List[List[float]]


class BlendshapePayload(BaseModel):
    blendshapes: Dict[str, float]


class MousePayload(BaseModel):
    landmarks: List[List[float]]
    move: bool = False
    smoothing: Optional[float] = 0.5


@app.get("/health")
def health():
    return {"status": "ok", "modules": ["gesture", "emotion", "sign", "mouse"]}


@app.post("/gesture")
def gesture(payload: LandmarkPayload):
    name, confidence = classify_gesture(payload.landmarks)
    return {"gesture": name, "confidence": confidence}


@app.post("/emotion")
def emotion(payload: BlendshapePayload):
    scores = score_emotions(payload.blendshapes)
    top = max(scores, key=scores.get)
    return {"emotion": top, "scores": scores}


@app.post("/sign")
def sign(payload: LandmarkPayload):
    letter, confidence = classify_sign(payload.landmarks)
    return {"letter": letter, "confidence": confidence}


@app.post("/mouse")
def mouse(payload: MousePayload):
    x, y, click = pointer_from_landmarks(payload.landmarks, payload.smoothing or 0.5)
    if payload.move:
        move_system_cursor(x, y, click)
    return {"x": x, "y": y, "click": click}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)

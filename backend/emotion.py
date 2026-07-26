"""Facial blendshape coefficients -> normalised emotion scores."""

from typing import Dict

EMOTIONS = ["Happy", "Sad", "Surprised", "Angry", "Neutral"]


def score_emotions(bs: Dict[str, float]) -> Dict[str, float]:
    def g(name: str) -> float:
        return float(bs.get(name, 0.0))

    smile = (g("mouthSmileLeft") + g("mouthSmileRight")) / 2
    frown = (g("mouthFrownLeft") + g("mouthFrownRight")) / 2
    brow_down = (g("browDownLeft") + g("browDownRight")) / 2
    brow_up = (g("browInnerUp") + g("browOuterUpLeft") + g("browOuterUpRight")) / 3
    jaw_open = g("jawOpen")
    eye_wide = (g("eyeWideLeft") + g("eyeWideRight")) / 2
    squint = (g("eyeSquintLeft") + g("eyeSquintRight")) / 2

    raw = {
        "Happy": smile * 1.6 + squint * 0.3,
        "Sad": frown * 1.5 + brow_up * 0.6,
        "Surprised": jaw_open * 1.2 + eye_wide * 1.2 + brow_up * 0.8,
        "Angry": brow_down * 1.8 + squint * 0.4,
        "Neutral": 0.28,
    }

    total = sum(raw.values()) or 1.0
    return {k: round(v / total, 4) for k, v in raw.items()}

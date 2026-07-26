"""Rule-based hand gesture classification (mirrors src/lib/vision.ts)."""

from typing import List, Sequence, Tuple

from utils.geometry import fingers_up, pinch_ratio


def classify_gesture(lm: List[Sequence[float]]) -> Tuple[str, float]:
    if not lm or len(lm) < 21:
        return "Unknown", 0.0

    thumb, index, middle, ring, pinky = fingers_up(lm)
    up = sum([thumb, index, middle, ring, pinky])
    ratio = pinch_ratio(lm)

    if ratio < 0.35 and middle and ring and pinky:
        return "OK", 0.90
    if up == 0:
        return "Fist", 0.94
    if up == 5:
        return "Open Palm", 0.95
    if index and middle and not ring and not pinky:
        return "Peace", 0.92
    if thumb and not any([index, middle, ring, pinky]):
        return "Thumbs Up", 0.90
    if index and not any([middle, ring, pinky]):
        return "Point", 0.91
    if index and pinky and not middle and not ring:
        return "Rock", 0.88
    if thumb and pinky and not index and not middle and not ring:
        return "Call Me", 0.85
    if up == 3 and index and middle and ring:
        return "Three", 0.86
    if up == 4 and not thumb:
        return "Four", 0.86
    return "Unknown", 0.40

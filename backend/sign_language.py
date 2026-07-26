"""Static finger-spelling subset (A, B, D, U, V, I, Y, O, 5)."""

from typing import List, Sequence, Tuple

from utils.geometry import dist, fingers_up, hand_scale, pinch_ratio


def classify_sign(lm: List[Sequence[float]]) -> Tuple[str, float]:
    if not lm or len(lm) < 21:
        return "-", 0.0

    thumb, index, middle, ring, pinky = fingers_up(lm)
    spread = dist(lm[8], lm[12]) / hand_scale(lm)
    ratio = pinch_ratio(lm)

    if ratio < 0.30 and not any([middle, ring, pinky]):
        return "O", 0.70
    if thumb and not any([index, middle, ring, pinky]):
        return "A", 0.82
    if index and middle and ring and pinky and not thumb:
        return "B", 0.84
    if index and not any([middle, ring, pinky]):
        return "D", 0.78
    if index and middle and not ring and not pinky and spread > 0.35:
        return "V", 0.83
    if index and middle and not ring and not pinky:
        return "U", 0.76
    if pinky and not any([index, middle, ring]):
        return "I", 0.80
    if thumb and pinky and not any([index, middle, ring]):
        return "Y", 0.81
    if all([thumb, index, middle, ring, pinky]):
        return "5", 0.85
    return "-", 0.30

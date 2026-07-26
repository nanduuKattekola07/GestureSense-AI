"""Shared geometry helpers for hand landmark lists ([[x, y, z], ...] length 21)."""

import math
from typing import List, Sequence

TIPS = [4, 8, 12, 16, 20]
PIPS = [3, 6, 10, 14, 18]


def dist(a: Sequence[float], b: Sequence[float]) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def hand_scale(lm: List[Sequence[float]]) -> float:
    return dist(lm[0], lm[9]) or 1.0


def fingers_up(lm: List[Sequence[float]]) -> List[bool]:
    """[thumb, index, middle, ring, pinky] — True when the finger is extended."""
    wrist = lm[0]
    out = []
    for i, tip in enumerate(TIPS):
        if i == 0:
            out.append(dist(lm[4], lm[17]) > dist(lm[3], lm[17]) * 1.15)
        else:
            out.append(dist(lm[tip], wrist) > dist(lm[PIPS[i]], wrist) * 1.08)
    return out


def pinch_ratio(lm: List[Sequence[float]]) -> float:
    return dist(lm[4], lm[8]) / hand_scale(lm)

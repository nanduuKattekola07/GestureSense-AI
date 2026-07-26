"""Index-fingertip pointer with pinch-to-click, optionally driving the OS cursor."""

from typing import List, Sequence, Tuple

from utils.geometry import fingers_up, pinch_ratio

_state = {"x": 0.5, "y": 0.5}


def pointer_from_landmarks(
    lm: List[Sequence[float]], smoothing: float = 0.5
) -> Tuple[float, float, bool]:
    if not lm or len(lm) < 21:
        return _state["x"], _state["y"], False

    tip = lm[8]
    alpha = 1.0 - min(0.95, max(0.0, smoothing))
    _state["x"] += (tip[0] - _state["x"]) * alpha
    _state["y"] += (tip[1] - _state["y"]) * alpha

    click = pinch_ratio(lm) < 0.38 and fingers_up(lm)[1]
    return round(_state["x"], 4), round(_state["y"], 4), bool(click)


def move_system_cursor(x: float, y: float, click: bool) -> None:
    """Move the real cursor. Requires pyautogui and a local desktop session."""
    try:
        import pyautogui
    except Exception:  # pragma: no cover - optional dependency
        return

    pyautogui.FAILSAFE = False
    width, height = pyautogui.size()
    pyautogui.moveTo(int(x * width), int(y * height), duration=0)
    if click:
        pyautogui.click()

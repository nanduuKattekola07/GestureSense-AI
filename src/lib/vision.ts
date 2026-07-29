export type Landmark = { x: number; y: number; z: number };

const WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const HAND_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let visionPromise: Promise<unknown> | null = null;

async function getVision() {
  const { FilesetResolver } = await import("@mediapipe/tasks-vision");
  if (!visionPromise) visionPromise = FilesetResolver.forVisionTasks(WASM_CDN);
  return visionPromise as Promise<Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>>;
}

export async function createHandLandmarker(numHands = 2) {
  const { HandLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await getVision();
  return HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
    runningMode: "VIDEO",
    numHands,
  });
}

export async function createFaceLandmarker() {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await getVision();
  return FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: true,
  });
}

/* ---------- hand geometry helpers ---------- */

const TIPS = [4, 8, 12, 16, 20];
const PIPS = [3, 6, 10, 14, 18];

export function dist(a: Landmark, b: Landmark) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** [thumb, index, middle, ring, pinky] — true when extended */
export function fingersUp(lm: Landmark[]): boolean[] {
  const wrist = lm[0];
  return TIPS.map((tip, i) => {
    if (i === 0) return dist(lm[4], lm[17]) > dist(lm[3], lm[17]) * 1.15;
    return dist(lm[tip], wrist) > dist(lm[PIPS[i]], wrist) * 1.08;
  });
}

export type GestureResult = { name: string; hint: string; confidence: number };

export function classifyGesture(lm: Landmark[]): GestureResult {
  const [thumb, index, middle, ring, pinky] = fingersUp(lm);
  const up = [thumb, index, middle, ring, pinky].filter(Boolean).length;
  const pinch = dist(lm[4], lm[8]);
  const scale = dist(lm[0], lm[9]) || 1;
  const pinchRatio = pinch / scale;

  if (pinchRatio < 0.35 && middle && ring && pinky)
    return { name: "OK", hint: "Thumb + index pinched, others open", confidence: 0.9 };
  if (up === 0) return { name: "Fist", hint: "All fingers closed", confidence: 0.94 };
  if (up === 5) return { name: "Open Palm", hint: "All fingers extended", confidence: 0.95 };
  if (index && middle && !ring && !pinky)
    return { name: "Peace", hint: "Index + middle up", confidence: 0.92 };
  if (thumb && !index && !middle && !ring && !pinky)
    return { name: "Thumbs Up", hint: "Thumb only", confidence: 0.9 };
  if (index && !middle && !ring && !pinky)
    return { name: "Point", hint: "Index only", confidence: 0.91 };
  if (index && !middle && !ring && pinky)
    return { name: "Rock", hint: "Index + pinky up", confidence: 0.88 };
  if (thumb && index && !middle && !ring && pinky)
    return { name: "Call Me", hint: "Thumb + pinky up", confidence: 0.85 };
  if (up === 3 && index && middle && ring)
    return { name: "Three", hint: "Three fingers up", confidence: 0.86 };
  if (up === 4 && !thumb)
    return { name: "Four", hint: "Four fingers up", confidence: 0.86 };
  return { name: "Unknown", hint: "No confident match", confidence: 0.4 };
}

/** Small static ASL-style alphabet subset from finger states. */
export function classifySign(lm: Landmark[]): GestureResult {
  const [thumb, index, middle, ring, pinky] = fingersUp(lm);
  const scale = dist(lm[0], lm[9]) || 1;
  const pinchRatio = dist(lm[4], lm[8]) / scale;
  const spread = dist(lm[8], lm[12]) / scale;

  if (pinchRatio < 0.3 && !middle && !ring && !pinky)
    return { name: "D-ish / O", hint: "Thumb meets index", confidence: 0.7 };
  if (!index && !middle && !ring && !pinky && thumb)
    return { name: "A", hint: "Closed fist, thumb aside", confidence: 0.82 };
  if (index && middle && ring && pinky && !thumb)
    return { name: "B", hint: "Flat hand, thumb tucked", confidence: 0.84 };
  if (index && !middle && !ring && !pinky)
    return { name: "D", hint: "Index up", confidence: 0.78 };
  if (index && middle && !ring && !pinky && spread > 0.35)
    return { name: "V", hint: "Index + middle spread", confidence: 0.83 };
  if (index && middle && !ring && !pinky)
    return { name: "U", hint: "Index + middle together", confidence: 0.76 };
  if (!index && !middle && !ring && pinky)
    return { name: "I", hint: "Pinky up", confidence: 0.8 };
  if (thumb && index && !middle && !ring && pinky)
    return { name: "Y", hint: "Thumb + pinky", confidence: 0.81 };
  if (thumb && index && middle && ring && pinky)
    return { name: "5 / Open", hint: "All fingers spread", confidence: 0.85 };
  return { name: "—", hint: "Hold a steady shape", confidence: 0.3 };
}

/* ---------- emotion from face blendshapes ---------- */

export type EmotionScores = Record<string, number>;

export const EMOTIONS = ["Happy", "Sad", "Surprised", "Angry", "Neutral"] as const;

export function scoreEmotions(
  categories: { categoryName: string; score: number }[],
): EmotionScores {
  const g = (n: string) => categories.find((c) => c.categoryName === n)?.score ?? 0;

  const smile = (g("mouthSmileLeft") + g("mouthSmileRight")) / 2;
  const frown = (g("mouthFrownLeft") + g("mouthFrownRight")) / 2;
  const browDown = (g("browDownLeft") + g("browDownRight")) / 2;
  const browUp = (g("browInnerUp") + g("browOuterUpLeft") + g("browOuterUpRight")) / 3;
  const jawOpen = g("jawOpen");
  const eyeWide = (g("eyeWideLeft") + g("eyeWideRight")) / 2;
  const squint = (g("eyeSquintLeft") + g("eyeSquintRight")) / 2;

  const raw: EmotionScores = {
    Happy: smile * 1.6 + squint * 0.3,
    Sad: frown * 1.5 + browUp * 0.6,
    Surprised: jawOpen * 1.2 + eyeWide * 1.2 + browUp * 0.8,
    Angry: browDown * 1.8 + squint * 0.4,
    Neutral: 0.28,
  };

  const total = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const out: EmotionScores = {};
  for (const k of Object.keys(raw)) out[k] = raw[k] / total;
  return out;
}

export function topEmotion(scores: EmotionScores) {
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0] as [string, number];
}

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

/* ---------- everyday sign phrases (static approximations) ---------- */

export const PHRASE_LIST = [
  "Hello", "Thank You", "Please", "Good", "Help", "Yes", "No",
  "Sorry", "I Love You", "You", "Okay", "Stop", "Bad",
] as const;

/**
 * Recognises common everyday signs as whole words instead of letters.
 * Uses hand shape plus the vertical zone of the hand in frame
 * (top = near head, middle = near chin, bottom = near chest).
 */
export function classifyPhrase(lm: Landmark[]): GestureResult {
  const [thumb, index, middle, ring, pinky] = fingersUp(lm);
  const up = [thumb, index, middle, ring, pinky].filter(Boolean).length;
  const scale = dist(lm[0], lm[9]) || 1;
  const pinchRatio = dist(lm[4], lm[8]) / scale;
  const spread = dist(lm[8], lm[12]) / scale;
  // vertical zone from the middle-finger knuckle
  const y = lm[9].y;
  const zone = y < 0.34 ? "top" : y < 0.62 ? "mid" : "low";

  if (pinchRatio < 0.32 && middle && ring && pinky)
    return { name: "Okay", hint: "Thumb + index pinched", confidence: 0.88 };

  if (up === 5) {
    if (zone === "top")
      return { name: "Hello", hint: "Open hand raised near your head", confidence: 0.86 };
    if (zone === "mid")
      return { name: "Thank You", hint: "Flat hand at chin level", confidence: 0.84 };
    return { name: "Please", hint: "Flat hand at chest level", confidence: 0.84 };
  }

  if (up === 4 && !thumb)
    return { name: "Stop", hint: "Four fingers up, thumb tucked", confidence: 0.8 };

  if (thumb && index && !middle && !ring && pinky)
    return { name: "I Love You", hint: "Thumb + index + pinky", confidence: 0.9 };

  if (thumb && !index && !middle && !ring && !pinky) {
    if (zone === "low")
      return { name: "Help", hint: "Thumb up low, near your chest", confidence: 0.82 };
    return { name: "Good", hint: "Thumb up", confidence: 0.88 };
  }

  if (!thumb && !index && !middle && !ring && pinky)
    return { name: "Bad", hint: "Pinky only", confidence: 0.75 };

  if (index && middle && !ring && !pinky) {
    if (spread > 0.35)
      return { name: "No", hint: "Index + middle spread, snap to thumb", confidence: 0.78 };
    return { name: "You", hint: "Index + middle together", confidence: 0.72 };
  }

  if (index && !middle && !ring && !pinky)
    return { name: "You", hint: "Pointing forward", confidence: 0.8 };

  if (up === 0) {
    if (zone === "low")
      return { name: "Sorry", hint: "Fist circling on your chest", confidence: 0.78 };
    return { name: "Yes", hint: "Fist nodding", confidence: 0.8 };
  }

  return { name: "—", hint: "Hold a steady sign", confidence: 0.3 };
}

/** How to pose each supported sign, for the practice / test mode. */
export const PHRASE_GUIDE: Record<string, string> = {
  Hello: "Open hand, all five fingers up, raised near your head",
  "Thank You": "Flat open hand held around chin level",
  Please: "Flat open hand held at chest level",
  Good: "Thumb up, other fingers closed, around chin level or higher",
  Help: "Thumb up, other fingers closed, held low near your chest",
  Yes: "Closed fist held around chin level or higher",
  No: "Index + middle up and spread apart",
  Sorry: "Closed fist held low near your chest",
  "I Love You": "Thumb, index and pinky up, middle and ring folded",
  You: "Index finger pointing forward",
  Okay: "Thumb and index pinched, other three fingers open",
  Stop: "Four fingers up, thumb tucked in",
  Bad: "Pinky finger only, other fingers closed",
};

import { useEffect, useRef, useState } from "react";
import {
  createFaceLandmarker,
  createHandLandmarker,
  HAND_CONNECTIONS,
  type Landmark,
} from "@/lib/vision";
import { readSettings } from "@/lib/settings";

export type VisionPayload = {
  hands: Landmark[][];
  handedness: string[];
  blendshapes: { categoryName: string; score: number }[];
  faceLandmarks: Landmark[][];
};

type Props = {
  mode: "hands" | "face";
  numHands?: number;
  onResult?: (payload: VisionPayload) => void;
  overlay?: React.ReactNode;
};

export function CameraStage({ mode, numHands = 1, onResult, overlay }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const callbackRef = useRef(onResult);
  const [status, setStatus] = useState<"idle" | "loading" | "running" | "error">("idle");
  const [message, setMessage] = useState("");
  const [fps, setFps] = useState(0);
  const [active, setActive] = useState(false);

  callbackRef.current = onResult;

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let landmarker: { detectForVideo: (v: HTMLVideoElement, t: number) => unknown; close: () => void } | null =
      null;
    let stream: MediaStream | null = null;
    let last = performance.now();
    let frames = 0;
    let fpsAt = performance.now();

    async function start() {
      try {
        setStatus("loading");
        setMessage("Loading on-device model…");
        landmarker = (await (mode === "hands"
          ? createHandLandmarker(numHands)
          : createFaceLandmarker())) as never;

        setMessage("Requesting camera…");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: "user" },
          audio: false,
        });
        if (stopped) return;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setStatus("running");
        setMessage("");
        loop();
      } catch (err) {
        if (stopped) return;
        setStatus("error");
        setMessage(
          err instanceof Error ? err.message : "Could not start the camera.",
        );
      }
    }

    function loop() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (stopped || !video || !canvas || !landmarker) return;
      if (video.readyState >= 2) {
        const now = performance.now();
        if (now - last > 8) {
          last = now;
          const settings = readSettings();
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext("2d");
          const res = landmarker.detectForVideo(video, now) as {
            landmarks?: Landmark[][];
            faceLandmarks?: Landmark[][];
            handedness?: { categoryName: string }[][];
            faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
          };

          const hands = res.landmarks ?? [];
          const faceLandmarks = res.faceLandmarks ?? [];

          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (settings.showLandmarks) {
              drawHands(ctx, hands, canvas.width, canvas.height);
              drawFace(ctx, faceLandmarks, canvas.width, canvas.height);
            }
          }

          callbackRef.current?.({
            hands,
            handedness: (res.handedness ?? []).map((h) => h[0]?.categoryName ?? ""),
            blendshapes: res.faceBlendshapes?.[0]?.categories ?? [],
            faceLandmarks,
          });

          frames += 1;
          if (now - fpsAt >= 1000) {
            setFps(Math.round((frames * 1000) / (now - fpsAt)));
            frames = 0;
            fpsAt = now;
          }
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    }

    start();

    return () => {
      stopped = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stream?.getTracks().forEach((t) => t.stop());
      try {
        landmarker?.close();
      } catch {
        /* ignore */
      }
    };
  }, [active, mode, numHands]);

  const mirror = typeof window !== "undefined" ? readSettings().mirror : true;

  return (
    <div className="panel relative overflow-hidden">
      <div className="relative aspect-video w-full bg-black/60 grid-lines">
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: mirror ? "scaleX(-1)" : undefined }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: mirror ? "scaleX(-1)" : undefined }}
        />
        <div className="pointer-events-none absolute inset-0">{overlay}</div>

        {!active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/70 px-6 text-center">
            <p className="label-mono">camera offline</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Everything runs on-device in your browser. No video ever leaves this
              machine.
            </p>
            <button
              onClick={() => setActive(true)}
              className="glow-ring rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
            >
              Start camera
            </button>
          </div>
        )}

        {active && status !== "running" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 px-6 text-center">
            <p className="label-mono">{status}</p>
            <p className="text-sm text-muted-foreground">{message || "Warming up…"}</p>
            {status === "error" && (
              <button
                onClick={() => setActive(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm"
              >
                Dismiss
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
        <span className="label-mono">
          {mode === "hands" ? "hand landmarker" : "face landmarker"} · {fps} fps
        </span>
        {active && (
          <button
            onClick={() => setActive(false)}
            className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            Stop
          </button>
        )}
      </div>
    </div>
  );
}

function drawHands(
  ctx: CanvasRenderingContext2D,
  hands: Landmark[][],
  w: number,
  h: number,
) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(45, 226, 210, 0.85)";
  ctx.fillStyle = "rgba(190, 242, 100, 0.95)";
  for (const lm of hands) {
    for (const [a, b] of HAND_CONNECTIONS) {
      if (!lm[a] || !lm[b]) continue;
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  faces: Landmark[][],
  w: number,
  h: number,
) {
  ctx.fillStyle = "rgba(45, 226, 210, 0.5)";
  for (const lm of faces) {
    for (let i = 0; i < lm.length; i += 3) {
      ctx.fillRect(lm[i].x * w, lm[i].y * h, 1.6, 1.6);
    }
  }
}

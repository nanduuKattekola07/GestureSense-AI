import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { dist, fingersUp } from "@/lib/vision";
import { logActivity, readSettings } from "@/lib/settings";

export const Route = createFileRoute("/virtual-mouse")({
  head: () => ({
    meta: [
      { title: "Virtual Mouse — GestureSense" },
      {
        name: "description",
        content:
          "Drive an on-screen cursor with your index finger and pinch to click, powered by on-device hand tracking.",
      },
      { property: "og:title", content: "Virtual Mouse — GestureSense" },
      {
        property: "og:description",
        content: "Hands-free pointer control with pinch-to-click hand tracking.",
      },
    ],
  }),
  component: MousePage,
});

type Target = { id: number; x: number; y: number; hit: boolean };

function makeTargets(): Target[] {
  return [
    { id: 1, x: 18, y: 24, hit: false },
    { id: 2, x: 72, y: 20, hit: false },
    { id: 3, x: 46, y: 52, hit: false },
    { id: 4, x: 22, y: 76, hit: false },
    { id: 5, x: 80, y: 72, hit: false },
  ];
}

function MousePage() {
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const [pinching, setPinching] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [targets, setTargets] = useState<Target[]>(makeTargets);
  const smoothed = useRef({ x: 50, y: 50 });
  const wasPinching = useRef(false);

  const onResult = useCallback((p: VisionPayload) => {
    const lm = p.hands[0];
    if (!lm) {
      setPinching(false);
      return;
    }
    const settings = readSettings();
    const tip = lm[8];
    const px = (settings.mirror ? 1 - tip.x : tip.x) * 100;
    const py = tip.y * 100;
    const a = 1 - Math.min(0.95, Math.max(0, settings.smoothing));
    smoothed.current = {
      x: smoothed.current.x + (px - smoothed.current.x) * a,
      y: smoothed.current.y + (py - smoothed.current.y) * a,
    };
    const pos = {
      x: Math.min(100, Math.max(0, smoothed.current.x)),
      y: Math.min(100, Math.max(0, smoothed.current.y)),
    };
    setCursor(pos);

    const scale = dist(lm[0], lm[9]) || 1;
    const isPinch = dist(lm[4], lm[8]) / scale < 0.38 && fingersUp(lm)[1];
    setPinching(isPinch);

    if (isPinch && !wasPinching.current) {
      setClicks((c) => c + 1);
      logActivity("mouse", "click");
      setTargets((ts) =>
        ts.map((t) =>
          !t.hit && Math.hypot(t.x - pos.x, t.y - pos.y) < 9 ? { ...t, hit: true } : t,
        ),
      );
    }
    wasPinching.current = isPinch;
  }, []);

  const remaining = targets.filter((t) => !t.hit).length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 04"
        title="Virtual Mouse"
        description="Your index fingertip becomes the pointer. Pinch thumb and index together to click the targets."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <div className="panel grid-lines relative aspect-video overflow-hidden">
            {targets.map((t) => (
              <div
                key={t.id}
                className={`absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition ${
                  t.hit
                    ? "border-accent/40 bg-accent/10 opacity-40"
                    : "border-primary/70 bg-primary/10"
                }`}
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
              />
            ))}
            <div
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,height,background-color] ${
                pinching ? "h-5 w-5 bg-accent" : "h-8 w-8 bg-primary/70"
              }`}
              style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            />
            <div className="absolute bottom-3 left-4 label-mono">
              x {cursor.x.toFixed(1)} · y {cursor.y.toFixed(1)} ·{" "}
              {pinching ? "click" : "hover"}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="label-mono">
              {remaining} targets left · {clicks} clicks
            </span>
            <button
              onClick={() => {
                setTargets(makeTargets());
                setClicks(0);
              }}
              className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
            >
              Reset targets
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <CameraStage mode="hands" numHands={1} onResult={onResult} />
          <div className="panel px-5 py-5 text-sm text-muted-foreground">
            Pointer smoothing is configurable in Settings. Higher smoothing feels
            calmer but adds latency.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

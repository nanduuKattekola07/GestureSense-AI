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
  const [pageMode, setPageMode] = useState(false);
  const [scrolling, setScrolling] = useState<"" | "up" | "down">("");
  const smoothed = useRef({ x: 50, y: 50 });
  const wasPinching = useRef(false);
  const scrollAnchor = useRef<number | null>(null);
  const pageModeRef = useRef(false);
  pageModeRef.current = pageMode;


  const onResult = useCallback((p: VisionPayload) => {
    const lm = p.hands[0];
    if (!lm) {
      setPinching(false);
      setScrolling("");
      scrollAnchor.current = null;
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
    const [, indexUp, middleUp, ringUp, pinkyUp] = fingersUp(lm);

    // Two-finger scroll: index + middle up, ring + pinky down.
    const scrollPose = indexUp && middleUp && !ringUp && !pinkyUp;
    if (scrollPose) {
      if (scrollAnchor.current === null) scrollAnchor.current = pos.y;
      const delta = pos.y - scrollAnchor.current;
      if (Math.abs(delta) > 2) {
        window.scrollBy({ top: delta * 6, behavior: "auto" });
        setScrolling(delta > 0 ? "down" : "up");
      } else {
        setScrolling("");
      }
      setPinching(false);
      wasPinching.current = false;
      return;
    }
    scrollAnchor.current = null;
    setScrolling("");

    const isPinch = dist(lm[4], lm[8]) / scale < 0.38 && indexUp;
    setPinching(isPinch);

    if (isPinch && !wasPinching.current) {
      setClicks((c) => c + 1);
      logActivity("mouse", "click");
      if (pageModeRef.current) {
        // Click whatever real element sits under the on-screen cursor.
        const cx = (pos.x / 100) * window.innerWidth;
        const cy = (pos.y / 100) * window.innerHeight;
        const el = document.elementFromPoint(cx, cy) as HTMLElement | null;
        el?.click();
      } else {
        setTargets((ts) =>
          ts.map((t) =>
            !t.hit && Math.hypot(t.x - pos.x, t.y - pos.y) < 9 ? { ...t, hit: true } : t,
          ),
        );
      }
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

      {pageMode && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background transition-[width,height,background-color]"
          style={{
            left: `${cursor.x}vw`,
            top: `${cursor.y}vh`,
            width: pinching ? 16 : 28,
            height: pinching ? 16 : 28,
            backgroundColor: pinching
              ? "var(--accent)"
              : "color-mix(in oklab, var(--primary) 75%, transparent)",
          }}
        />
      )}

      <div className="panel mb-4 flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <p className="text-sm font-semibold">Control the whole window</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Move the pointer across the entire page and pinch to click real buttons
            and links, instead of only the practice area.
          </p>
        </div>
        <button
          role="switch"
          aria-checked={pageMode}
          aria-label="Control the whole window"
          onClick={() => setPageMode((v) => !v)}
          className={`h-6 w-11 shrink-0 rounded-full border transition ${
            pageMode ? "border-primary bg-primary/80" : "border-border bg-secondary"
          }`}
        >
          <span
            className={`block h-4.5 w-4.5 rounded-full bg-background transition-transform ${
              pageMode ? "translate-x-5.5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>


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
              {scrolling ? `scroll ${scrolling}` : pinching ? "click" : "hover"}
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
            Raise index + middle fingers (ring and pinky down) and move your hand
            up or down to scroll the page — the further you move, the faster it
            scrolls. Pointer smoothing is configurable in Settings.
          </div>

        </div>
      </div>
    </AppShell>
  );
}

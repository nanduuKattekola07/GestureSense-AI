import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { classifyGesture, fingersUp } from "@/lib/vision";
import { logActivity, readSettings } from "@/lib/settings";

export const Route = createFileRoute("/gesture")({
  head: () => ({
    meta: [
      { title: "Gesture Recognition — GestureSense" },
      {
        name: "description",
        content:
          "Live 21-point hand tracking that classifies fist, open palm, peace, point, OK and other gestures in the browser.",
      },
      { property: "og:title", content: "Gesture Recognition — GestureSense" },
      {
        property: "og:description",
        content: "Real-time hand gesture classification with on-device landmarks.",
      },
    ],
  }),
  component: GesturePage,
});

const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Pinky"];

function GesturePage() {
  const [gesture, setGesture] = useState({ name: "—", hint: "Waiting for a hand", confidence: 0 });
  const [digits, setDigits] = useState<boolean[]>([false, false, false, false, false]);
  const [history, setHistory] = useState<{ name: string; at: number }[]>([]);
  const lastName = useRef("");

  const onResult = useCallback((p: VisionPayload) => {
    const lm = p.hands[0];
    if (!lm) {
      setGesture({ name: "—", hint: "No hand in frame", confidence: 0 });
      setDigits([false, false, false, false, false]);
      return;
    }
    const g = classifyGesture(lm);
    setDigits(fingersUp(lm));
    setGesture(g);

    const min = readSettings().confidence;
    if (g.confidence >= min && g.name !== "Unknown" && g.name !== lastName.current) {
      lastName.current = g.name;
      logActivity("gesture", g.name);
      setHistory((h) => [{ name: g.name, at: Date.now() }, ...h].slice(0, 12));
    }
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 01"
        title="Gesture Recognition"
        description="Hold a single hand in frame. Landmarks are extracted locally and matched against a geometric rule set."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CameraStage mode="hands" numHands={1} onResult={onResult} />

        <div className="space-y-4">
          <div className="panel px-5 py-6">
            <p className="label-mono">detected gesture</p>
            <p className="mt-2 font-display text-4xl font-bold text-primary">
              {gesture.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{gesture.hint}</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${Math.round(gesture.confidence * 100)}%` }}
              />
            </div>
            <p className="label-mono mt-2">
              confidence {Math.round(gesture.confidence * 100)}%
            </p>
          </div>

          <div className="panel px-5 py-5">
            <p className="label-mono">finger state</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {FINGERS.map((f, i) => (
                <div
                  key={f}
                  className={`rounded-lg border px-1 py-3 text-center text-[11px] font-semibold transition ${
                    digits[i]
                      ? "border-accent/70 bg-accent/15 text-accent"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {f}
                </div>
              ))}
            </div>
          </div>

          <div className="panel px-5 py-5">
            <p className="label-mono">recognition log</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {history.length === 0 && (
                <li className="text-muted-foreground">No gestures yet.</li>
              )}
              {history.map((h) => (
                <li key={h.at} className="flex justify-between rounded-md bg-secondary/60 px-3 py-1.5">
                  <span className="font-medium">{h.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(h.at).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

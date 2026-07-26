import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { classifySign } from "@/lib/vision";
import { logActivity } from "@/lib/settings";

export const Route = createFileRoute("/sign-language")({
  head: () => ({
    meta: [
      { title: "Sign Language — GestureSense" },
      {
        name: "description",
        content:
          "Finger-spelling recognition with a dwell timer that assembles stable hand shapes into words.",
      },
      { property: "og:title", content: "Sign Language — GestureSense" },
      {
        property: "og:description",
        content: "Static hand-shape recognition that spells out text hands-free.",
      },
    ],
  }),
  component: SignPage,
});

const DWELL_MS = 1200;

function SignPage() {
  const [sign, setSign] = useState({ name: "—", hint: "Waiting for a hand", confidence: 0 });
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("");
  const stable = useRef<{ name: string; since: number } | null>(null);

  const onResult = useCallback((p: VisionPayload) => {
    const lm = p.hands[0];
    if (!lm) {
      setSign({ name: "—", hint: "No hand in frame", confidence: 0 });
      stable.current = null;
      setProgress(0);
      return;
    }
    const s = classifySign(lm);
    setSign(s);

    const now = performance.now();
    if (!stable.current || stable.current.name !== s.name) {
      stable.current = { name: s.name, since: now };
      setProgress(0);
      return;
    }
    const held = now - stable.current.since;
    setProgress(Math.min(1, held / DWELL_MS));
    if (held >= DWELL_MS && s.name !== "—") {
      stable.current = { name: s.name, since: now + 600 };
      const letter = s.name.split(" ")[0].replace(/[^A-Z0-9]/g, "") || "?";
      setText((t) => (t + letter).slice(-40));
      logActivity("sign", letter);
    }
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 03"
        title="Sign Language"
        description="Hold a static finger-spelling shape steady for about a second to commit the letter to the buffer."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CameraStage mode="hands" numHands={1} onResult={onResult} />

        <div className="space-y-4">
          <div className="panel px-5 py-6">
            <p className="label-mono">current shape</p>
            <p className="mt-2 font-display text-5xl font-bold text-primary">{sign.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{sign.hint}</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="label-mono mt-2">dwell to commit</p>
          </div>

          <div className="panel px-5 py-5">
            <div className="flex items-center justify-between">
              <p className="label-mono">text buffer</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setText((t) => t + " ")}
                  className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                >
                  Space
                </button>
                <button
                  onClick={() => setText((t) => t.slice(0, -1))}
                  className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                >
                  Delete
                </button>
                <button
                  onClick={() => setText("")}
                  className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                >
                  Clear
                </button>
              </div>
            </div>
            <p className="mt-3 min-h-16 break-words rounded-lg bg-secondary/60 px-4 py-3 font-mono text-xl tracking-[0.2em]">
              {text || <span className="text-muted-foreground">…</span>}
            </p>
          </div>

          <div className="panel px-5 py-5 text-sm text-muted-foreground">
            Supported shapes: A, B, D, U, V, I, Y, O and open 5. This is a static
            subset — motion letters like J and Z need a temporal model.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

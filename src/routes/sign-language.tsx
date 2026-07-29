import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { classifyPhrase, PHRASE_LIST } from "@/lib/vision";
import { logActivity } from "@/lib/settings";

export const Route = createFileRoute("/sign-language")({
  head: () => ({
    meta: [
      { title: "Sign Language — GestureSense" },
      {
        name: "description",
        content:
          "Recognises everyday signs like please, thank you, help and good, and speaks them out as text.",
      },
      { property: "og:title", content: "Sign Language — GestureSense" },
      {
        property: "og:description",
        content: "Everyday sign recognition that turns hand signs into readable phrases.",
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
    const s = classifyPhrase(lm);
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
      const word = s.name;
      setText((t) => (t ? `${t} ${word}` : word).split(" ").slice(-14).join(" "));
      logActivity("sign", word);
    }
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 03"
        title="Sign Language"
        description="Hold an everyday sign steady for about a second and it is added to the sentence below."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CameraStage mode="hands" numHands={1} onResult={onResult} />

        <div className="space-y-4">
          <div className="panel px-5 py-6">
            <p className="label-mono">current sign</p>
            <p className="mt-2 font-display text-4xl font-bold text-primary">{sign.name}</p>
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
              <p className="label-mono">sentence</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setText((t) => t.split(" ").slice(0, -1).join(" "))}
                  className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                >
                  Undo word
                </button>
                <button
                  onClick={() => setText("")}
                  className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                >
                  Clear
                </button>
              </div>
            </div>
            <p className="mt-3 min-h-16 break-words rounded-lg bg-secondary/60 px-4 py-3 text-xl font-medium">
              {text || <span className="text-muted-foreground">…</span>}
            </p>
          </div>

          <div className="panel px-5 py-5 text-sm text-muted-foreground">
            <p className="label-mono mb-2">supported signs</p>
            <div className="flex flex-wrap gap-2">
              {PHRASE_LIST.map((w) => (
                <span key={w} className="rounded-full border border-border px-2.5 py-1 text-xs">
                  {w}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs">
              Shape plus hand height decides the word — open palm near your head is
              “Hello”, at chin level “Thank You”, at chest level “Please”.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

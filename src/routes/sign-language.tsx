import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { classifyPhrase, PHRASE_GUIDE, PHRASE_LIST } from "@/lib/vision";
import { logActivity } from "@/lib/settings";

export const Route = createFileRoute("/sign-language")({
  head: () => ({
    meta: [
      { title: "Sign Language — GestureSense" },
      {
        name: "description",
        content:
          "Recognises everyday signs like please, thank you, help and good, with a practice mode to test each pose live.",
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
const PRACTICE_HOLD_MS = 700;

type Mode = "sentence" | "practice";

function SignPage() {
  const [mode, setMode] = useState<Mode>("sentence");
  const [sign, setSign] = useState({ name: "—", hint: "Waiting for a hand", confidence: 0 });
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("");
  const [target, setTarget] = useState<string>(PHRASE_LIST[0]);
  const [passed, setPassed] = useState<Record<string, boolean>>({});
  const [matchHold, setMatchHold] = useState(0);

  const stable = useRef<{ name: string; since: number } | null>(null);
  const matchSince = useRef<number | null>(null);
  const modeRef = useRef<Mode>("sentence");
  const targetRef = useRef<string>(PHRASE_LIST[0]);
  modeRef.current = mode;
  targetRef.current = target;

  const onResult = useCallback((p: VisionPayload) => {
    const lm = p.hands[0];
    if (!lm) {
      setSign({ name: "—", hint: "No hand in frame", confidence: 0 });
      stable.current = null;
      matchSince.current = null;
      setProgress(0);
      setMatchHold(0);
      return;
    }
    const s = classifyPhrase(lm);
    setSign(s);
    const now = performance.now();

    if (modeRef.current === "practice") {
      const hit = s.name === targetRef.current;
      if (!hit) {
        matchSince.current = null;
        setMatchHold(0);
        return;
      }
      if (matchSince.current === null) matchSince.current = now;
      const held = now - matchSince.current;
      setMatchHold(Math.min(1, held / PRACTICE_HOLD_MS));
      if (held >= PRACTICE_HOLD_MS) {
        setPassed((prev) => (prev[s.name] ? prev : { ...prev, [s.name]: true }));
      }
      return;
    }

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

  const switchMode = (m: Mode) => {
    setMode(m);
    stable.current = null;
    matchSince.current = null;
    setProgress(0);
    setMatchHold(0);
  };

  const isMatch = mode === "practice" && sign.name === target;
  const passedCount = Object.keys(passed).length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 03"
        title="Sign Language"
        description="Build sentences from everyday signs, or switch to pose test mode to try each sign and see live whether it is recognised."
      />

      <div className="mb-4 inline-flex rounded-lg border border-border p-1">
        {(["sentence", "practice"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`rounded-md px-4 py-1.5 text-sm transition ${
              mode === m
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary"
            }`}
          >
            {m === "sentence" ? "Sentence mode" : "Pose test mode"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CameraStage mode="hands" numHands={1} onResult={onResult} />

        <div className="space-y-4">
          <div className="panel px-5 py-6">
            <p className="label-mono">detected sign</p>
            <p
              className={`mt-2 font-display text-4xl font-bold ${
                isMatch ? "text-accent" : "text-primary"
              }`}
            >
              {sign.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{sign.hint}</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-accent transition-[width]"
                style={{
                  width: `${Math.round((mode === "practice" ? matchHold : progress) * 100)}%`,
                }}
              />
            </div>
            <p className="label-mono mt-2">
              {mode === "practice" ? "hold to confirm" : "dwell to commit"}
            </p>
          </div>

          {mode === "practice" ? (
            <>
              <div className="panel px-5 py-5">
                <div className="flex items-center justify-between">
                  <p className="label-mono">target sign</p>
                  <span className="label-mono">
                    {passedCount}/{PHRASE_LIST.length} verified
                  </span>
                </div>
                <p className="mt-2 font-display text-2xl font-semibold">{target}</p>
                <p className="mt-1 text-sm text-muted-foreground">{PHRASE_GUIDE[target]}</p>
                <p
                  className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${
                    isMatch
                      ? "bg-accent/15 text-accent"
                      : "bg-secondary/60 text-muted-foreground"
                  }`}
                >
                  {isMatch
                    ? matchHold >= 1
                      ? "Recognised — nice, that pose works."
                      : "Match detected, keep holding…"
                    : "Not matching yet — adjust your hand."}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setPassed({})}
                    className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                  >
                    Reset results
                  </button>
                  <button
                    onClick={() => {
                      const i = PHRASE_LIST.indexOf(target as (typeof PHRASE_LIST)[number]);
                      setTarget(PHRASE_LIST[(i + 1) % PHRASE_LIST.length]);
                      matchSince.current = null;
                      setMatchHold(0);
                    }}
                    className="rounded-md border border-border px-3 py-1.5 text-xs transition hover:bg-secondary"
                  >
                    Next sign
                  </button>
                </div>
              </div>

              <div className="panel px-5 py-5">
                <p className="label-mono mb-2">pick a sign to test</p>
                <div className="flex flex-wrap gap-2">
                  {PHRASE_LIST.map((w) => (
                    <button
                      key={w}
                      onClick={() => {
                        setTarget(w);
                        matchSince.current = null;
                        setMatchHold(0);
                      }}
                      className={`rounded-full border px-2.5 py-1 text-xs transition ${
                        target === w
                          ? "border-primary bg-primary/15 text-primary"
                          : passed[w]
                            ? "border-accent/60 text-accent"
                            : "border-border text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      {passed[w] ? `✓ ${w}` : w}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

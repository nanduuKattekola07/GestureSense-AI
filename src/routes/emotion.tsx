import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CameraStage, type VisionPayload } from "@/components/CameraStage";
import { EMOTIONS, scoreEmotions, topEmotion, type EmotionScores } from "@/lib/vision";
import { logActivity, readSettings } from "@/lib/settings";

export const Route = createFileRoute("/emotion")({
  head: () => ({
    meta: [
      { title: "Emotion Detection — GestureSense" },
      {
        name: "description",
        content:
          "Facial blendshape analysis that estimates happy, sad, surprised, angry and neutral states in real time.",
      },
      { property: "og:title", content: "Emotion Detection — GestureSense" },
      {
        property: "og:description",
        content: "Live on-device facial expression scoring from 52 blendshapes.",
      },
    ],
  }),
  component: EmotionPage,
});

const EMOJI: Record<string, string> = {
  Happy: "😄",
  Sad: "😔",
  Surprised: "😮",
  Angry: "😠",
  Neutral: "😐",
};

function EmotionPage() {
  const [scores, setScores] = useState<EmotionScores>({});
  const [current, setCurrent] = useState("—");
  const [face, setFace] = useState(false);
  const last = useRef("");

  const onResult = useCallback((p: VisionPayload) => {
    if (p.blendshapes.length === 0) {
      setFace(false);
      setCurrent("—");
      setScores({});
      return;
    }
    setFace(true);
    const s = scoreEmotions(p.blendshapes);
    setScores(s);
    const [name, value] = topEmotion(s);
    setCurrent(name);
    if (value >= readSettings().confidence * 0.6 && name !== last.current) {
      last.current = name;
      logActivity("emotion", name);
    }
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="module 02"
        title="Emotion Detection"
        description="A face mesh with 52 blendshape coefficients is combined into weighted emotion scores, updated every frame."
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CameraStage mode="face" onResult={onResult} />

        <div className="space-y-4">
          <div className="panel px-5 py-6 text-center">
            <p className="label-mono">dominant emotion</p>
            <p className="mt-2 text-6xl">{EMOJI[current] ?? "🙈"}</p>
            <p className="mt-2 font-display text-2xl font-bold text-primary">{current}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {face ? "Face locked" : "No face detected"}
            </p>
          </div>

          <div className="panel px-5 py-5">
            <p className="label-mono">distribution</p>
            <div className="mt-3 space-y-3">
              {EMOTIONS.map((e) => {
                const v = Math.round((scores[e] ?? 0) * 100);
                return (
                  <div key={e}>
                    <div className="flex justify-between text-sm">
                      <span>{e}</span>
                      <span className="text-muted-foreground">{v}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className={`h-full rounded-full transition-all ${
                          e === current ? "bg-primary" : "bg-muted-foreground/50"
                        }`}
                        style={{ width: `${v}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel px-5 py-5 text-sm text-muted-foreground">
            Tip: exaggerate expressions slightly and keep even lighting on your face
            for cleaner separation between angry and neutral.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

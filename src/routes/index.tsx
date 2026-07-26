import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GestureSense — On-device Gesture & Emotion AI" },
      {
        name: "description",
        content:
          "Control your machine with your hands and read emotion in real time. Four vision modules, zero uploads, all in the browser.",
      },
      { property: "og:title", content: "GestureSense — On-device Gesture & Emotion AI" },
      {
        property: "og:description",
        content:
          "Real-time gesture, emotion, sign language and virtual mouse modules running fully on-device.",
      },
    ],
  }),
  component: Home,
});

const MODULES = [
  {
    to: "/gesture",
    name: "Gesture Recognition",
    copy: "21-point hand tracking classified into fist, palm, peace, point, OK and more.",
  },
  {
    to: "/emotion",
    name: "Emotion Detection",
    copy: "52 facial blendshapes mapped to happy, sad, surprised, angry and neutral.",
  },
  {
    to: "/sign-language",
    name: "Sign Language",
    copy: "Static finger-spelling shapes assembled into words with a dwell timer.",
  },
  {
    to: "/virtual-mouse",
    name: "Virtual Mouse",
    copy: "Move a cursor with your index finger and pinch to click — no hardware.",
  },
] as const;

function Home() {
  return (
    <AppShell>
      <section className="panel grid-lines relative overflow-hidden px-6 py-14 sm:px-12 sm:py-20">
        <p className="label-mono">on-device computer vision</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-6xl">
          Your hands and your face are the
          <span className="text-primary"> interface</span>.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground">
          GestureSense runs four real-time vision modules straight in your browser
          using MediaPipe. Camera frames never leave your device.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/gesture"
            className="glow-ring rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
          >
            Launch gesture module
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg border border-border px-5 py-3 text-sm font-semibold transition hover:bg-secondary"
          >
            Open dashboard
          </Link>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {MODULES.map((m) => (
          <Link
            key={m.to}
            to={m.to}
            className="panel group px-5 py-6 transition hover:border-primary/60"
          >
            <h2 className="font-display text-lg font-bold transition group-hover:text-primary">
              {m.name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{m.copy}</p>
            <span className="label-mono mt-4 inline-block text-primary">open →</span>
          </Link>
        ))}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Private by design", "Inference happens locally with WebGL/WASM. No frames uploaded."],
          ["Real time", "Typically 25–60 fps on a modern laptop, with live landmark overlays."],
          ["Tunable", "Confidence, smoothing, mirroring and overlays configurable in Settings."],
        ].map(([t, c]) => (
          <div key={t} className="panel px-5 py-5">
            <h3 className="font-display text-base font-bold">{t}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{c}</p>
          </div>
        ))}
      </section>
    </AppShell>
  );
}

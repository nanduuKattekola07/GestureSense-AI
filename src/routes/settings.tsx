import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { useSettings } from "@/lib/settings";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — GestureSense" },
      {
        name: "description",
        content:
          "Tune camera mirroring, landmark overlays, detection confidence and pointer smoothing for the vision modules.",
      },
      { property: "og:title", content: "Settings — GestureSense" },
      {
        property: "og:description",
        content: "Configure mirroring, overlays, confidence and smoothing.",
      },
    ],
  }),
  component: SettingsPage,
});

function Toggle({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border py-4 last:border-0">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={`mt-1 h-6 w-11 shrink-0 rounded-full border transition ${
          value ? "border-primary bg-primary/80" : "border-border bg-secondary"
        }`}
      >
        <span
          className={`block h-4.5 w-4.5 rounded-full bg-background transition-transform ${
            value ? "translate-x-5.5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function SettingsPage() {
  const { settings, update, reset } = useSettings();

  return (
    <AppShell>
      <PageHeader
        eyebrow="configuration"
        title="Settings"
        description="Preferences are stored locally in this browser and applied to every module."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel px-5 py-2">
          <Toggle
            label="Mirror camera"
            description="Flip the preview horizontally so it behaves like a mirror."
            value={settings.mirror}
            onChange={(v) => update({ mirror: v })}
          />
          <Toggle
            label="Show landmarks"
            description="Draw the hand skeleton and face mesh over the video feed."
            value={settings.showLandmarks}
            onChange={(v) => update({ showLandmarks: v })}
          />
          <Toggle
            label="Sound feedback"
            description="Reserved for audio cues on recognition events."
            value={settings.sound}
            onChange={(v) => update({ sound: v })}
          />
        </div>

        <div className="panel space-y-6 px-5 py-6">
          <div>
            <div className="flex justify-between text-sm font-semibold">
              <span>Minimum confidence</span>
              <span className="text-primary">
                {Math.round(settings.confidence * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={settings.confidence}
              onChange={(e) => update({ confidence: Number(e.target.value) })}
              className="mt-3 w-full accent-[var(--primary)]"
              aria-label="Minimum confidence"
            />
            <p className="mt-2 text-sm text-muted-foreground">
              Detections below this score are not logged.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-sm font-semibold">
              <span>Pointer smoothing</span>
              <span className="text-primary">
                {Math.round(settings.smoothing * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.9}
              step={0.05}
              value={settings.smoothing}
              onChange={(e) => update({ smoothing: Number(e.target.value) })}
              className="mt-3 w-full accent-[var(--primary)]"
              aria-label="Pointer smoothing"
            />
            <p className="mt-2 text-sm text-muted-foreground">
              Used by the virtual mouse cursor.
            </p>
          </div>

          <button
            onClick={reset}
            className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-secondary"
          >
            Reset to defaults
          </button>
        </div>
      </div>

      <div className="panel mt-4 px-5 py-5 text-sm text-muted-foreground">
        Camera access is requested per module and released when you press Stop.
        Frames are processed with WebAssembly/WebGL inside this tab and are never
        transmitted.
      </div>
    </AppShell>
  );
}

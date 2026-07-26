import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, PageHeader, Stat } from "@/components/AppShell";
import { clearActivity, readActivity, type ActivityEntry } from "@/lib/settings";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — GestureSense" },
      {
        name: "description",
        content:
          "Session overview for the gesture, emotion, sign language and virtual mouse modules.",
      },
      { property: "og:title", content: "Dashboard — GestureSense" },
      {
        property: "og:description",
        content: "Module status and recent recognition activity at a glance.",
      },
    ],
  }),
  component: Dashboard,
});

const MODULES = [
  { to: "/gesture", name: "Gesture", key: "gesture" },
  { to: "/emotion", name: "Emotion", key: "emotion" },
  { to: "/sign-language", name: "Sign Language", key: "sign" },
  { to: "/virtual-mouse", name: "Virtual Mouse", key: "mouse" },
] as const;

function Dashboard() {
  const [log, setLog] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    setLog(readActivity());
  }, []);

  const counts = MODULES.map((m) => ({
    ...m,
    count: log.filter((l) => l.module === m.key).length,
  }));

  return (
    <AppShell>
      <PageHeader
        eyebrow="overview"
        title="Dashboard"
        description="Everything recognised in this browser, tracked locally. Clear it any time."
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="events logged" value={String(log.length)} />
        <Stat
          label="modules used"
          value={String(counts.filter((c) => c.count > 0).length)}
        />
        <Stat
          label="last activity"
          value={log[0] ? new Date(log[0].at).toLocaleTimeString() : "—"}
        />
        <Stat label="runtime" value="on-device" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="panel px-5 py-5">
          <h2 className="font-display text-lg font-bold">Modules</h2>
          <ul className="mt-4 space-y-2">
            {counts.map((m) => (
              <li key={m.key}>
                <Link
                  to={m.to}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/60"
                >
                  <span>{m.name}</span>
                  <span className="label-mono text-primary">{m.count} events</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel px-5 py-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Recent activity</h2>
            <button
              onClick={() => {
                clearActivity();
                setLog([]);
              }}
              className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground transition hover:text-foreground"
            >
              Clear
            </button>
          </div>
          <div className="mt-4 max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {log.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nothing yet — open a module and start the camera.
              </p>
            )}
            {log.map((entry, i) => (
              <div
                key={`${entry.at}-${i}`}
                className="flex items-center justify-between rounded-md bg-secondary/60 px-3 py-2 text-sm"
              >
                <span className="label-mono">{entry.module}</span>
                <span className="font-medium">{entry.label}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(entry.at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

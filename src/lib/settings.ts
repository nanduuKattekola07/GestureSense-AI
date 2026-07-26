import { useCallback, useEffect, useState } from "react";

export type AppSettings = {
  mirror: boolean;
  showLandmarks: boolean;
  confidence: number; // 0..1 minimum confidence to accept a detection
  smoothing: number; // 0..1 pointer smoothing for virtual mouse
  sound: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  mirror: true,
  showLandmarks: true,
  confidence: 0.6,
  smoothing: 0.5,
  sound: false,
};

const KEY = "agei.settings";

export function readSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(readSettings());
  }, []);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, update, reset };
}

/* ---------- lightweight activity log ---------- */

export type ActivityEntry = {
  module: string;
  label: string;
  at: number;
};

const LOG_KEY = "agei.activity";

export function logActivity(module: string, label: string) {
  if (typeof window === "undefined") return;
  try {
    const list: ActivityEntry[] = JSON.parse(
      window.localStorage.getItem(LOG_KEY) ?? "[]",
    );
    list.unshift({ module, label, at: Date.now() });
    window.localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    /* ignore */
  }
}

export function readActivity(): ActivityEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function clearActivity() {
  try {
    window.localStorage.removeItem(LOG_KEY);
  } catch {
    /* ignore */
  }
}

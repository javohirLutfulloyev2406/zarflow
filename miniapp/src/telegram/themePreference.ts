import { useSyncExternalStore } from "react";

export type ThemePreference = "AUTO" | "LIGHT" | "DARK";
export type ResolvedTheme = "dark" | "light";

const STORAGE_KEY = "zf.theme";

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "AUTO" || value === "LIGHT" || value === "DARK";
}

export function resolveTheme(pref: ThemePreference, telegramIsDark: boolean): ResolvedTheme {
  if (pref === "LIGHT") return "light";
  if (pref === "DARK") return "dark";
  return telegramIsDark ? "dark" : "light";
}

export function readCachedThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isThemePreference(stored) ? stored : "AUTO";
  } catch {
    return "AUTO";
  }
}

function writeCachedThemePreference(pref: ThemePreference): void {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // best-effort cache only -- private mode / disabled storage
  }
}

/** Telegram's raw WebApp bridge, readable synchronously before the SDK boots (see main.tsx). */
export function readTelegramColorScheme(): ResolvedTheme | undefined {
  const telegram = (window as unknown as { Telegram?: { WebApp?: { colorScheme?: string } } }).Telegram;
  const scheme = telegram?.WebApp?.colorScheme;
  return scheme === "dark" || scheme === "light" ? scheme : undefined;
}

let current: ThemePreference = readCachedThemePreference();
const listeners = new Set<() => void>();

function getSnapshot(): ThemePreference {
  return current;
}

/** Applies a new preference everywhere: the reactive store, and the localStorage cache. */
export function setThemePreference(pref: ThemePreference): void {
  current = pref;
  writeCachedThemePreference(pref);
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Reactive across the app: Profile's segmented control writes it, AppShell reads it. */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getSnapshot);
}
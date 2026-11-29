import { useEffect } from "react";
import { miniApp, useSignal } from "@telegram-apps/sdk-react";

import { resolveTheme, type ResolvedTheme, type ThemePreference } from "./themePreference";

const DARK_SURFACE = "#0d192b";
const LIGHT_SURFACE = "#f4f1e8";

/**
 * Resolves `pref` against Telegram's own dark/light signal, stamps the result onto
 * `<html data-theme>` (which `styles/tokens.css` uses to re-map the brand's CSS variables),
 * and syncs Telegram's own chrome colors to match. Re-runs on both `pref` and Telegram's
 * theme changing.
 */
export function useAppTheme(pref: ThemePreference): void {
  const telegramIsDark = useSignal(miniApp.isDark);

  useEffect(() => {
    const resolved = resolveTheme(pref, telegramIsDark);
    document.documentElement.dataset.theme = resolved;
    const color = resolved === "dark" ? DARK_SURFACE : LIGHT_SURFACE;
    miniApp.setHeaderColor.ifAvailable(color);
    miniApp.setBackgroundColor.ifAvailable(color);
  }, [pref, telegramIsDark]);
}

/** The currently-resolved light/dark appearance, reactive to both `pref` and Telegram's own signal. */
export function useResolvedTheme(pref: ThemePreference): ResolvedTheme {
  const telegramIsDark = useSignal(miniApp.isDark);
  return resolveTheme(pref, telegramIsDark);
}
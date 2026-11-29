import type { Language } from "../api/types";
import { getDictionary } from "../i18n/dictionary";

const LANGUAGE_CACHE_KEY = "zf.language";

/**
 * This screen renders before any login happens, so there is no user profile to read a
 * language from. Falls back to a cached language (if anything ever wrote one) and then
 * the browser's own language, matching the backend's defaultLanguageFor prefix match.
 */
function resolveLanguage(): Language {
  try {
    const cached = localStorage.getItem(LANGUAGE_CACHE_KEY);
    if (cached === "uz" || cached === "ru" || cached === "en") {
      return cached;
    }
  } catch {
    // best-effort cache only -- private mode / disabled storage
  }
  const navigatorLanguage = navigator.language?.toLowerCase() ?? "";
  if (navigatorLanguage.startsWith("ru")) return "ru";
  if (navigatorLanguage.startsWith("en")) return "en";
  return "uz";
}

const botUsername = import.meta.env.VITE_BOT_USERNAME;

export function OutsideTelegramScreen() {
  const botLink = botUsername ? `https://t.me/${botUsername}` : undefined;
  const dictionary = getDictionary(resolveLanguage());

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface px-6 text-center text-fg">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-selected">
        <span className="font-heading text-2xl font-bold text-accent-fg">Z</span>
      </div>
      <p className="font-heading text-lg font-semibold">ZarFlow</p>
      <p className="text-sm text-muted">{dictionary.outsideTelegram.subtitle}</p>
      {botLink ? (
        <a
          href={botLink}
          className="rounded-full bg-selected px-5 py-2 text-sm font-medium text-on-selected"
        >
          {dictionary.outsideTelegram.openBot}
        </a>
      ) : null}
    </div>
  );
}

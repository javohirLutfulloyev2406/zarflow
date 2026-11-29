import type { Language } from "../api/types";

/** Mirrors the backend's UserAccountsService.defaultLanguageFor exactly. */
export function defaultLanguageFor(languageCode: string | undefined): Language {
  if (languageCode?.startsWith("ru")) return "ru";
  if (languageCode?.startsWith("en")) return "en";
  return "uz";
}

import type { Language } from "../api/types";

export type FeedbackKind = "SUGGESTION" | "BUG" | "QUESTION";

const FEEDBACK_USERNAME = import.meta.env.VITE_FEEDBACK_USERNAME || "javohir_jasurovich";

/** Prefilled template text, by language -- ru has its own translation, anything else (including
 * en) falls back to uz, per the owner's spec: these are messages sent to a real person, not
 * general UI chrome. Never include a user id or other personal data in these templates. */
function templateFor(kind: FeedbackKind, language: Language): string {
  const russian = language === "ru";
  if (kind === "SUGGESTION") {
    return russian ? "Привет! Моё предложение по ZarFlow:\n\n" : "Salom! ZarFlow bo'yicha taklifim:\n\n";
  }
  if (kind === "BUG") {
    return russian
      ? "Привет! Нашёл проблему в ZarFlow.\nГде: \nЧто произошло: \n"
      : "Salom! ZarFlow'da muammo topdim.\nQayerda: \nNima bo'ldi: \n";
  }
  return russian ? "Привет! Вопрос по ZarFlow:\n\n" : "Salom! ZarFlow bo'yicha savolim:\n\n";
}

export function feedbackLink(kind: FeedbackKind, language: Language): string {
  const text = templateFor(kind, language);
  return `https://t.me/${FEEDBACK_USERNAME}?text=${encodeURIComponent(text)}`;
}

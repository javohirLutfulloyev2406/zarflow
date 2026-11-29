import { openTelegramLink } from "@telegram-apps/sdk-react";

import { BugIcon, LightbulbIcon, QuestionIcon } from "../components/icons";
import { feedbackLink, type FeedbackKind } from "../feedback/feedback";
import { useDictionary } from "../i18n/dictionary";
import { useLanguage } from "../i18n/useLanguage";

export function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const dictionary = useDictionary();
  const language = useLanguage();

  function choose(kind: FeedbackKind) {
    const link = feedbackLink(kind, language);
    if (openTelegramLink.isAvailable()) {
      openTelegramLink(link);
    } else {
      window.open(link, "_blank");
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div
        className="flex flex-col gap-3 rounded-t-2xl bg-raised p-5 text-fg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="font-heading text-lg font-semibold">{dictionary.profile.feedbackLabel}</h2>

        <button
          type="button"
          onClick={() => choose("SUGGESTION")}
          className="flex items-center gap-3 rounded-xl bg-surface p-3 text-left"
        >
          <LightbulbIcon className="shrink-0 text-accent-fg" />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{dictionary.profile.feedbackSuggestion}</span>
            <span className="text-xs text-muted">{dictionary.profile.feedbackSuggestionHint}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => choose("BUG")}
          className="flex items-center gap-3 rounded-xl bg-surface p-3 text-left"
        >
          <BugIcon className="shrink-0 text-warn" />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{dictionary.profile.feedbackBug}</span>
            <span className="text-xs text-muted">{dictionary.profile.feedbackBugHint}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => choose("QUESTION")}
          className="flex items-center gap-3 rounded-xl bg-surface p-3 text-left"
        >
          <QuestionIcon className="shrink-0 text-muted" />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{dictionary.profile.feedbackQuestion}</span>
            <span className="text-xs text-muted">{dictionary.profile.feedbackQuestionHint}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

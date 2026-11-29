import { useDictionary } from "../i18n/dictionary";

export function HelpVideoSheet({ onClose }: { onClose: () => void }) {
  const dictionary = useDictionary();

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div
        className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-t-2xl bg-raised p-5 text-fg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">{dictionary.profile.helpVideoLabel}</h2>
          <button type="button" onClick={onClose} aria-label={dictionary.profile.helpVideoClose} className="text-muted">
            ✕
          </button>
        </div>
        <video src="/media/tutorial.mp4" controls playsInline className="w-full rounded-xl bg-surface" />
      </div>
    </div>
  );
}

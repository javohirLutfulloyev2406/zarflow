import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { EmptyStateCard } from "../components/EmptyStateCard";
import { FormField } from "../components/FormField";
import { SkeletonCard } from "../components/SkeletonCard";
import { useAuth } from "../auth/AuthProvider";
import { setAuthState } from "../auth/store";
import { getHabitSummary } from "../api/habits";
import { getNotificationSettings, updateNotificationSettings } from "../api/notifications";
import { ApiError } from "../api/problemDetail";
import type { Achievement, AchievementCode, Language, NotificationSettings, ThemePreference, UserProfile } from "../api/types";
import { getMe, updateDisplayName } from "../api/users";
import { useDictionary } from "../i18n/dictionary";
import { useLanguage } from "../i18n/useLanguage";
import { useUpdateSettings } from "../settings/useUpdateSettings";
import { setThemePreference, useThemePreference } from "../telegram/themePreference";
import { useBackButton } from "../telegram/useBackButton";
import { FeedbackSheet } from "./FeedbackSheet";
import { HelpVideoSheet } from "./HelpVideoSheet";
import { useTimezoneSearch } from "./useTimezoneSearch";

export function Profile() {
  useBackButton(true);
  const dictionary = useDictionary();
  const { data, isPending, isError } = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="font-heading text-lg font-semibold">{dictionary.profile.title}</h1>
      {isPending ? <SkeletonCard label="" /> : null}
      {isError ? <EmptyStateCard>{dictionary.error.generic}</EmptyStateCard> : null}
      {data ? <ProfileSections profile={data} /> : null}
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-raised p-4">
      <p className="text-xs font-medium text-muted">{title}</p>
      {children}
    </div>
  );
}

function SavedBadge({ visible }: { visible: boolean }) {
  const dictionary = useDictionary();
  if (!visible) {
    return null;
  }
  return (
    <span role="status" aria-live="polite" className="text-xs text-success">
      {dictionary.profile.saved} ✓
    </span>
  );
}

function ProfileSections({ profile }: { profile: UserProfile }) {
  const dictionary = useDictionary();
  const [showHelp, setShowHelp] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  return (
    <>
      <SectionCard title={dictionary.profile.sections.general}>
        <DisplayNameField initialValue={profile.displayName ?? ""} />
        <div>
          <p className="text-xs text-muted">{dictionary.profile.firstName}</p>
          <p className="text-sm">{profile.firstName}</p>
        </div>
      </SectionCard>

      <SectionCard title={dictionary.profile.sections.appearance}>
        <ThemeField />
        <LanguageField />
      </SectionCard>

      <SectionCard title={dictionary.profile.sections.finance}>
        <TimezoneField profile={profile} />
        <IncomeField profile={profile} />
      </SectionCard>

      <DailyReportField />
      <AchievementsField />

      <SectionCard title={dictionary.profile.sections.help}>
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className="zf-press rounded-xl bg-surface px-4 py-3 text-left text-sm font-medium text-fg"
        >
          {dictionary.profile.helpVideoLabel}
        </button>
        <button
          type="button"
          onClick={() => setShowFeedback(true)}
          className="zf-press rounded-xl bg-surface px-4 py-3 text-left text-sm font-medium text-fg"
        >
          {dictionary.profile.feedbackLabel}
        </button>
      </SectionCard>
      {showHelp ? <HelpVideoSheet onClose={() => setShowHelp(false)} /> : null}
      {showFeedback ? <FeedbackSheet onClose={() => setShowFeedback(false)} /> : null}
    </>
  );
}

const THEME_OPTIONS: ThemePreference[] = ["AUTO", "LIGHT", "DARK"];

function ThemeField() {
  const dictionary = useDictionary();
  const themePreference = useThemePreference();
  const settings = useUpdateSettings();

  function choose(next: ThemePreference) {
    if (next === themePreference || settings.isSaving) {
      return;
    }
    const previous = themePreference;
    setThemePreference(next);
    settings.save({ themePreference: next }, "themePreference", () => setThemePreference(previous));
  }

  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <p className="text-xs text-muted">{dictionary.profile.themeLabel}</p>
        <SavedBadge visible={settings.isSaved("themePreference")} />
      </div>
      <div className="flex gap-2">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => choose(option)}
            className={`rounded-full px-4 py-1 text-sm ${
              themePreference === option ? "bg-selected text-on-selected" : "bg-surface text-muted"
            }`}
          >
            {dictionary.profile.themeOption[option]}
          </button>
        ))}
      </div>
      {settings.error ? (
        <p role="alert" className="mt-1 text-xs text-warn">
          {settings.error}
        </p>
      ) : null}
    </div>
  );
}

const LANGUAGES: Language[] = ["uz", "ru", "en"];

function LanguageField() {
  const dictionary = useDictionary();
  const language = useLanguage();
  const settings = useUpdateSettings();

  function choose(next: Language) {
    if (next === language || settings.isSaving) {
      return;
    }
    const previous = language;
    setAuthState({ language: next });
    settings.save({ language: next }, "language", () => setAuthState({ language: previous }));
  }

  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <p className="text-xs text-muted">{dictionary.profile.language}</p>
        <SavedBadge visible={settings.isSaved("language")} />
      </div>
      <div className="flex gap-2">
        {LANGUAGES.map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => choose(lang)}
            className={`rounded-full px-4 py-1 text-sm ${
              language === lang ? "bg-selected text-on-selected" : "bg-surface text-muted"
            }`}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
      {settings.error ? (
        <p role="alert" className="mt-1 text-xs text-warn">
          {settings.error}
        </p>
      ) : null}
    </div>
  );
}

function TimezoneField({ profile }: { profile: UserProfile }) {
  const dictionary = useDictionary();
  const settings = useUpdateSettings();
  const { query, setQuery, matches } = useTimezoneSearch(profile.timezone);

  function choose(zone: string) {
    setQuery(zone);
    if (zone === profile.timezone) {
      return;
    }
    settings.save({ timezone: zone }, "timezone");
  }

  return (
    <div>
      <FormField
        label={
          <span className="flex items-center gap-2">
            <span>{dictionary.profile.timezone}</span>
            <SavedBadge visible={settings.isSaved("timezone")} />
          </span>
        }
        error={settings.error ?? undefined}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={dictionary.profile.timezoneSearchPlaceholder}
          className="w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg"
        />
      </FormField>
      {query.trim() !== "" && matches.length === 0 ? (
        <p className="mt-1 text-xs text-muted">{dictionary.profile.timezoneNoResults}</p>
      ) : (
        <ul className="mt-1 max-h-32 overflow-y-auto rounded-lg bg-surface">
          {matches.map((zone) => (
            <li key={zone}>
              <button
                type="button"
                onClick={() => choose(zone)}
                className={`w-full px-3 py-1 text-left text-sm ${
                  zone === profile.timezone ? "text-accent-fg" : "text-muted"
                }`}
              >
                {zone}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const INCOME_PATTERN = /^\d+(\.\d{1,2})?$/;

function IncomeField({ profile }: { profile: UserProfile }) {
  const dictionary = useDictionary();
  const settings = useUpdateSettings();
  const [value, setValue] = useState(profile.expectedMonthlyIncome ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);
  const valueRef = useRef(value);
  const baselineRef = useRef(profile.expectedMonthlyIncome ?? "");

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    baselineRef.current = profile.expectedMonthlyIncome ?? "";
  }, [profile.expectedMonthlyIncome]);

  function flush() {
    const trimmed = valueRef.current.trim();
    if (trimmed === baselineRef.current.trim()) {
      setValidationError(null);
      return;
    }
    if (trimmed !== "" && !INCOME_PATTERN.test(trimmed)) {
      setValidationError(dictionary.validation.incomeInvalid);
      return;
    }
    setValidationError(null);
    baselineRef.current = trimmed;
    settings.save({ expectedMonthlyIncome: trimmed === "" ? null : trimmed }, "expectedMonthlyIncome");
  }

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        flush();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flush();
    };
    // Runs once: `flush` always reads the latest value/baseline via refs, so it stays
    // correct on unmount even though this effect itself never re-subscribes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <FormField
      label={
        <span className="flex items-center gap-2">
          <span>{dictionary.profile.expectedMonthlyIncome}</span>
          <SavedBadge visible={settings.isSaved("expectedMonthlyIncome")} />
        </span>
      }
      error={validationError ?? settings.error ?? undefined}
    >
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={flush}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        placeholder={dictionary.profile.incomePlaceholder}
        className="w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg"
      />
    </FormField>
  );
}

function DailyReportField() {
  const { data } = useQuery({ queryKey: ["notificationSettings"], queryFn: getNotificationSettings });

  if (!data) {
    return null;
  }
  return <DailyReportForm initial={data} />;
}

function DailyReportForm({ initial }: { initial: NotificationSettings }) {
  const dictionary = useDictionary();
  const [enabled, setEnabled] = useState(initial.dailyReportEnabled);
  const [time, setTime] = useState(initial.dailyReportTime);
  const [weeklyReport, setWeeklyReport] = useState(initial.weeklyReport);
  const [monthlyReport, setMonthlyReport] = useState(initial.monthlyReport);
  const [message, setMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: {
      dailyReportEnabled: boolean;
      dailyReportTime: string;
      weeklyReport: boolean;
      monthlyReport: boolean;
    }) => updateNotificationSettings(body),
    onSuccess: () => setMessage(dictionary.profile.saved),
    onError: (err: unknown) => {
      setMessage(err instanceof ApiError ? (err.problem.detail ?? dictionary.error.generic) : dictionary.error.generic);
    },
  });

  function save(nextEnabled: boolean, nextTime: string, nextWeekly: boolean, nextMonthly: boolean) {
    setMessage(null);
    mutation.mutate({
      dailyReportEnabled: nextEnabled,
      dailyReportTime: nextTime,
      weeklyReport: nextWeekly,
      monthlyReport: nextMonthly,
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-raised p-4">
      <p className="text-sm font-medium">{dictionary.notifications.dailyReportTitle}</p>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{dictionary.notifications.dailyReportEnabledLabel}</span>
        <button
          type="button"
          onClick={() => {
            const next = !enabled;
            setEnabled(next);
            save(next, time, weeklyReport, monthlyReport);
          }}
          className={`rounded-full px-4 py-1 text-xs ${enabled ? "bg-selected text-on-selected" : "bg-surface text-muted"}`}
        >
          {enabled ? dictionary.notifications.on : dictionary.notifications.off}
        </button>
      </div>
      <div className="flex items-center justify-between">
        <label className="text-xs text-muted" htmlFor="daily-report-time">
          {dictionary.notifications.dailyReportTimeLabel}
        </label>
        <input
          id="daily-report-time"
          type="time"
          value={time}
          onChange={(event) => {
            const next = event.target.value;
            setTime(next);
            save(enabled, next, weeklyReport, monthlyReport);
          }}
          className="rounded-lg bg-surface px-3 py-1 text-sm text-fg"
        />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{dictionary.notifications.weeklyReportLabel}</span>
        <button
          type="button"
          onClick={() => {
            const next = !weeklyReport;
            setWeeklyReport(next);
            save(enabled, time, next, monthlyReport);
          }}
          className={`rounded-full px-4 py-1 text-xs ${weeklyReport ? "bg-selected text-on-selected" : "bg-surface text-muted"}`}
        >
          {weeklyReport ? dictionary.notifications.on : dictionary.notifications.off}
        </button>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{dictionary.notifications.monthlyReportLabel}</span>
        <button
          type="button"
          onClick={() => {
            const next = !monthlyReport;
            setMonthlyReport(next);
            save(enabled, time, weeklyReport, next);
          }}
          className={`rounded-full px-4 py-1 text-xs ${monthlyReport ? "bg-selected text-on-selected" : "bg-surface text-muted"}`}
        >
          {monthlyReport ? dictionary.notifications.on : dictionary.notifications.off}
        </button>
      </div>
      {message ? <p className="text-xs text-success">{message}</p> : null}
    </div>
  );
}

function AchievementsField() {
  const dictionary = useDictionary();
  const { data } = useQuery({ queryKey: ["habits"], queryFn: getHabitSummary });

  if (!data) {
    return null;
  }

  return (
    <div className="rounded-2xl bg-raised p-4">
      <p className="mb-3 text-sm font-medium">{dictionary.achievements.title}</p>
      <div className="grid grid-cols-2 gap-2">
        {data.achievements.map((achievement) => (
          <AchievementTile key={achievement.code} achievement={achievement} />
        ))}
      </div>
    </div>
  );
}

const ACHIEVEMENT_SEEN_KEY = "zf.ach.seen";

function readSeenAchievements(): Set<string> {
  try {
    const raw = localStorage.getItem(ACHIEVEMENT_SEEN_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function markAchievementSeen(code: string): void {
  try {
    const seen = readSeenAchievements();
    seen.add(code);
    localStorage.setItem(ACHIEVEMENT_SEEN_KEY, JSON.stringify([...seen]));
  } catch {
    // best-effort cache only -- private mode / disabled storage
  }
}

function AchievementTile({ achievement }: { achievement: Achievement }) {
  const dictionary = useDictionary();
  const code: AchievementCode = achievement.code;
  const [isNewlyUnlocked, setIsNewlyUnlocked] = useState(false);

  useEffect(() => {
    if (!achievement.unlocked || readSeenAchievements().has(code)) {
      return;
    }
    markAchievementSeen(code);
    const raf = requestAnimationFrame(() => setIsNewlyUnlocked(true));
    return () => cancelAnimationFrame(raf);
    // Runs once per tile mount -- unlocked achievements never re-lock, so re-checking on
    // every render would only ever repeat the same "seen" write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`flex flex-col gap-1 rounded-xl p-3 text-center ${
        achievement.unlocked ? "bg-surface" : "bg-surface opacity-40"
      } ${isNewlyUnlocked ? "zf-ach-glow" : ""}`}
    >
      <span className={`text-2xl ${achievement.unlocked ? "" : "grayscale"} ${isNewlyUnlocked ? "zf-pop" : ""}`}>
        {achievement.unlocked ? "🏆" : "🔒"}
      </span>
      <p className={`text-xs font-medium ${achievement.unlocked ? "text-accent-fg" : "text-muted"}`}>
        {dictionary.achievements.codeLabel[code]}
      </p>
      <p className="text-xs text-muted">
        {achievement.unlocked ? dictionary.achievements.codeDescription[code] : dictionary.achievements.locked}
      </p>
    </div>
  );
}

function DisplayNameField({ initialValue }: { initialValue: string }) {
  const dictionary = useDictionary();
  const { setDisplayName } = useAuth();
  const [value, setValue] = useState(initialValue);
  const [message, setMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (displayName: string) => updateDisplayName({ displayName }),
    onSuccess: (updated) => {
      setDisplayName(updated.displayName ?? value.trim());
      setMessage(dictionary.profile.saved);
    },
    onError: (err: unknown) => {
      setMessage(err instanceof ApiError ? (err.problem.detail ?? dictionary.error.generic) : dictionary.error.generic);
    },
  });

  return (
    <div>
      <label className="mb-1 block text-xs text-muted" htmlFor="display-name">
        {dictionary.profile.displayName}
      </label>
      <div className="flex gap-2">
        <input
          id="display-name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={dictionary.profile.displayNamePlaceholder}
          maxLength={50}
          className="w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg"
        />
        <button
          type="button"
          onClick={() => {
            setMessage(null);
            const trimmed = value.trim();
            if (trimmed) {
              mutation.mutate(trimmed);
            }
          }}
          disabled={mutation.isPending || value.trim() === ""}
          className="rounded-lg bg-selected px-4 py-2 text-sm font-medium text-on-selected disabled:opacity-50"
        >
          {dictionary.profile.save}
        </button>
      </div>
      {message ? <p className="mt-1 text-xs text-success">{message}</p> : null}
    </div>
  );
}

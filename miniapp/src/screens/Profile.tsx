import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { EmptyStateCard } from "../components/EmptyStateCard";
import { SkeletonCard } from "../components/SkeletonCard";
import { useAuth } from "../auth/AuthProvider";
import { setAuthState } from "../auth/store";
import { getHabitSummary } from "../api/habits";
import { getNotificationSettings, updateNotificationSettings } from "../api/notifications";
import { ApiError } from "../api/problemDetail";
import type {
  Achievement,
  AchievementCode,
  Language,
  NotificationSettings,
  ThemePreference,
  UpdateSettingsRequest,
  UserProfile,
} from "../api/types";
import { getMe, updateDisplayName, updateSettings } from "../api/users";
import { useDictionary } from "../i18n/dictionary";
import { setThemePreference, useThemePreference } from "../telegram/themePreference";
import { useBackButton } from "../telegram/useBackButton";
import { FeedbackSheet } from "./FeedbackSheet";
import { HelpVideoSheet } from "./HelpVideoSheet";
import { useTimezoneSearch } from "./useTimezoneSearch";

export function Profile() {
  useBackButton(true);
  const dictionary = useDictionary();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="font-heading text-lg font-semibold">{dictionary.profile.title}</h1>
      {isPending ? <SkeletonCard label="" /> : null}
      {isError ? <EmptyStateCard>{dictionary.error.generic}</EmptyStateCard> : null}
      {data ? <ProfileForm profile={data} onReload={refetch} /> : null}
    </div>
  );
}

function ProfileForm({
  profile,
  onReload,
}: {
  profile: UserProfile;
  onReload: () => void;
}) {
  const dictionary = useDictionary();
  const [language, setLanguage] = useState<Language>(profile.language);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [income, setIncome] = useState(profile.expectedMonthlyIncome ?? "");
  const themePreference = useThemePreference();
  const { query, setQuery, matches } = useTimezoneSearch(profile.timezone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  const mutation = useMutation({
    mutationFn: (body: UpdateSettingsRequest) => updateSettings(body),
    onSuccess: (updated) => {
      setAuthState({ language: updated.language });
      setFieldErrors({});
      setMessage(dictionary.profile.saved);
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setMessage(dictionary.profile.conflict);
          onReload();
          return;
        }
        const errors: Record<string, string> = {};
        for (const fieldError of err.problem.errors ?? []) {
          errors[fieldError.field] = fieldError.message;
        }
        setFieldErrors(errors);
        setMessage(err.problem.detail ?? null);
        return;
      }
      setMessage(dictionary.error.generic);
    },
  });

  function handleSave() {
    setMessage(null);
    mutation.mutate({
      language,
      timezone,
      expectedMonthlyIncome: income.trim() === "" ? null : income.trim(),
      themePreference,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <DisplayNameField initialValue={profile.displayName ?? ""} />

      <button
        type="button"
        onClick={() => setShowHelp(true)}
        className="rounded-2xl bg-raised px-4 py-3 text-left text-sm font-medium text-fg"
      >
        {dictionary.profile.helpVideoLabel}
      </button>
      {showHelp ? <HelpVideoSheet onClose={() => setShowHelp(false)} /> : null}

      <div>
        <p className="text-xs text-muted">{dictionary.profile.firstName}</p>
        <p className="text-sm">{profile.firstName}</p>
      </div>

      <button
        type="button"
        onClick={() => setShowFeedback(true)}
        className="rounded-2xl bg-raised px-4 py-3 text-left text-sm font-medium text-fg"
      >
        {dictionary.profile.feedbackLabel}
      </button>
      {showFeedback ? <FeedbackSheet onClose={() => setShowFeedback(false)} /> : null}

      <ThemeField profile={profile} />

      <div>
        <p className="mb-1 text-xs text-muted">{dictionary.profile.language}</p>
        <div className="flex gap-2">
          {(["uz", "ru", "en"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`rounded-full px-4 py-1 text-sm ${
                language === lang ? "bg-selected text-on-selected" : "bg-raised text-muted"
              }`}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted" htmlFor="timezone-search">
          {dictionary.profile.timezone}
        </label>
        <input
          id="timezone-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={dictionary.profile.timezoneSearchPlaceholder}
          className="w-full rounded-lg bg-raised px-3 py-2 text-sm text-fg"
        />
        {query.trim() !== "" && matches.length === 0 ? (
          <p className="mt-1 text-xs text-muted">{dictionary.profile.timezoneNoResults}</p>
        ) : (
          <ul className="mt-1 max-h-32 overflow-y-auto rounded-lg bg-raised">
            {matches.map((zone) => (
              <li key={zone}>
                <button
                  type="button"
                  onClick={() => {
                    setTimezone(zone);
                    setQuery(zone);
                  }}
                  className={`w-full px-3 py-1 text-left text-sm ${
                    zone === timezone ? "text-accent-fg" : "text-muted"
                  }`}
                >
                  {zone}
                </button>
              </li>
            ))}
          </ul>
        )}
        {fieldErrors.timezone ? (
          <p className="text-xs text-warn">{fieldErrors.timezone}</p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted" htmlFor="income">
          {dictionary.profile.expectedMonthlyIncome}
        </label>
        <input
          id="income"
          type="text"
          inputMode="decimal"
          value={income}
          onChange={(event) => setIncome(event.target.value)}
          placeholder={dictionary.profile.incomePlaceholder}
          className="w-full rounded-lg bg-raised px-3 py-2 text-sm text-fg"
        />
        {fieldErrors.expectedMonthlyIncome ? (
          <p className="text-xs text-warn">{fieldErrors.expectedMonthlyIncome}</p>
        ) : null}
      </div>

      {message ? <p className="text-sm text-success">{message}</p> : null}

      <button
        type="button"
        onClick={handleSave}
        disabled={mutation.isPending}
        className="rounded-full bg-selected py-3 text-sm font-medium text-on-selected disabled:opacity-50"
      >
        {dictionary.profile.save}
      </button>

      <DailyReportField />
      <AchievementsField />
    </div>
  );
}

const THEME_OPTIONS: ThemePreference[] = ["AUTO", "LIGHT", "DARK"];

function ThemeField({ profile }: { profile: UserProfile }) {
  const dictionary = useDictionary();
  const themePreference = useThemePreference();
  const [message, setMessage] = useState<string | null>(null);

  const mutation = useMutation({ mutationFn: (body: UpdateSettingsRequest) => updateSettings(body) });

  function choose(next: ThemePreference) {
    if (next === themePreference || mutation.isPending) {
      return;
    }
    const previous = themePreference;
    setMessage(null);
    setThemePreference(next);
    mutation.mutate(
      {
        language: profile.language,
        timezone: profile.timezone,
        expectedMonthlyIncome: profile.expectedMonthlyIncome,
        themePreference: next,
      },
      {
        onError: (err: unknown) => {
          setThemePreference(previous);
          setMessage(err instanceof ApiError ? (err.problem.detail ?? dictionary.error.generic) : dictionary.error.generic);
        },
      },
    );
  }

  return (
    <div>
      <p className="mb-1 text-xs text-muted">{dictionary.profile.themeLabel}</p>
      <div className="flex gap-2">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => choose(option)}
            className={`rounded-full px-4 py-1 text-sm ${
              themePreference === option ? "bg-selected text-on-selected" : "bg-raised text-muted"
            }`}
          >
            {dictionary.profile.themeOption[option]}
          </button>
        ))}
      </div>
      {message ? <p className="mt-1 text-xs text-warn">{message}</p> : null}
    </div>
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

function AchievementTile({ achievement }: { achievement: Achievement }) {
  const dictionary = useDictionary();
  const code: AchievementCode = achievement.code;
  return (
    <div
      className={`flex flex-col gap-1 rounded-xl p-3 text-center ${
        achievement.unlocked ? "bg-surface" : "bg-surface opacity-40"
      }`}
    >
      <span className={`text-2xl ${achievement.unlocked ? "" : "grayscale"}`}>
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
          className="w-full rounded-lg bg-raised px-3 py-2 text-sm text-fg"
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

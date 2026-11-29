import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getHabitSummary } from "../api/habits";
import { dismissInsight, listInsights } from "../api/insights";
import { getTodayBudget } from "../api/budgets";
import { listCategories } from "../api/categories";
import { getDebtStrategy, listDebts } from "../api/debts";
import { listUpcomingOccurrences } from "../api/recurring";
import { getTodayAndMonth } from "../api/summary";
import { getMe } from "../api/users";
import type { Debt, Insight, Language, TodayBudgetResponse, UpcomingOccurrence, UserProfile } from "../api/types";
import { todayKey } from "../analytics/month";
import { categoryName } from "../categories/categoryName";
import { SemicircleGauge } from "../budget/SemicircleGauge";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { EmptyStateCard } from "../components/EmptyStateCard";
import { MoonIcon, SunIcon } from "../components/icons";
import { SkeletonCard } from "../components/SkeletonCard";
import { useAuth } from "../auth/AuthProvider";
import { setAuthState } from "../auth/store";
import { useDictionary } from "../i18n/dictionary";
import { useLanguage } from "../i18n/useLanguage";
import { formatMoney } from "../money/formatMoney";
import { createRiseStagger } from "../styles/rise";
import { useUpdateSettings } from "../settings/useUpdateSettings";
import { hapticLightImpact } from "../telegram/haptics";
import { useResolvedTheme } from "../telegram/theme";
import { setThemePreference, useThemePreference } from "../telegram/themePreference";

export function Home() {
  const dictionary = useDictionary();
  const language = useLanguage();
  const { user } = useAuth();
  const name = user?.displayName ?? user?.firstName ?? "";

  const me = useQuery({ queryKey: ["me"], queryFn: getMe });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: listCategories });
  const summary = useQuery({ queryKey: ["summary"], queryFn: getTodayAndMonth });
  const budgetToday = useQuery({ queryKey: ["budget", "today"], queryFn: getTodayBudget });
  const upcoming = useQuery({ queryKey: ["recurring", "upcoming", 7], queryFn: () => listUpcomingOccurrences(7) });
  const habitSummary = useQuery({ queryKey: ["habits"], queryFn: getHabitSummary });
  const insights = useQuery({ queryKey: ["insights"], queryFn: listInsights });
  const debtsQuery = useQuery({ queryKey: ["debts"], queryFn: listDebts });
  const activeDebts = (debtsQuery.data ?? []).filter((d) => d.status === "ACTIVE");
  const settings = useUpdateSettings();

  function categoryLabel(categoryId: string | null): string {
    const category = categories.find((c) => c.id === categoryId);
    if (!category) return "";
    return categoryName(category, language);
  }

  const nextRise = createRiseStagger();

  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="font-heading text-lg font-semibold">{dictionary.greeting(name)}</h1>
          {habitSummary.data && habitSummary.data.currentStreak > 0 ? (
            <StreakChip streak={habitSummary.data.currentStreak} />
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <HeaderQuickControls profile={me.data} settings={settings} />
          <Link
            to="/profile"
            aria-label="Profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-selected"
          >
            <span className="font-heading text-sm font-bold text-accent-fg">
              {(name || "Z").charAt(0).toUpperCase()}
            </span>
          </Link>
        </div>
      </header>

      {settings.error ? (
        <p role="alert" className="text-sm text-warn">
          {settings.error}
        </p>
      ) : null}

      {budgetToday.data ? (
        <div className="zf-rise" style={nextRise()}>
          <BudgetHeroCard data={budgetToday.data} />
        </div>
      ) : null}

      {insights.data?.[0] ? (
        <div className="zf-rise" style={nextRise()}>
          <InsightCard insight={insights.data[0]} />
        </div>
      ) : null}

      {upcoming.data && upcoming.data.length > 0 ? (
        <div className="zf-rise" style={nextRise()}>
          <UpcomingPaymentsCard occurrences={upcoming.data} />
        </div>
      ) : null}

      {activeDebts.length > 0 ? (
        <div className="zf-rise" style={nextRise()}>
          <DebtsCard debts={activeDebts} />
        </div>
      ) : null}

      {activeDebts.length >= 2 ? (
        <div className="zf-rise" style={nextRise()}>
          <StrategyCard />
        </div>
      ) : null}

      {summary.isPending ? (
        <>
          <SkeletonCard label={dictionary.home.todaySpent} />
          <SkeletonCard label={dictionary.home.balancesTitle} />
        </>
      ) : summary.isError ? (
        <EmptyStateCard>{dictionary.error.generic}</EmptyStateCard>
      ) : (
        <>
          <div className="zf-rise rounded-2xl bg-raised p-4" style={nextRise()}>
            <p className="text-xs text-muted">{dictionary.home.todaySpent}</p>
            <p className="font-heading text-2xl font-semibold text-fg">
              {formatMoney(summary.data.today.total, language)}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {summary.data.today.expenses.length === 0 ? (
                <p className="text-xs text-muted">{dictionary.home.noExpensesToday}</p>
              ) : (
                summary.data.today.expenses.map((expense) => (
                  <div key={expense.id} className="flex items-center justify-between text-sm">
                    <span>{categoryLabel(expense.categoryId)}</span>
                    <span className="text-warn">-{formatMoney(expense.amount, language)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="zf-rise grid grid-cols-3 gap-2" style={nextRise()}>
            <div className="rounded-2xl bg-raised p-3 text-center">
              <p className="text-xs text-muted">{dictionary.home.monthIncome}</p>
              <p className="text-sm font-semibold text-success">
                <AnimatedNumber value={summary.data.month.income} language={language} />
              </p>
            </div>
            <div className="rounded-2xl bg-raised p-3 text-center">
              <p className="text-xs text-muted">{dictionary.home.monthExpense}</p>
              <p className="text-sm font-semibold text-warn">
                <AnimatedNumber value={summary.data.month.expense} language={language} />
              </p>
            </div>
            <div className="rounded-2xl bg-raised p-3 text-center">
              <p className="text-xs text-muted">{dictionary.home.monthNet}</p>
              <p className="text-sm font-semibold text-fg">
                <AnimatedNumber value={summary.data.month.net} language={language} />
              </p>
            </div>
          </div>

          <div className="zf-rise rounded-2xl bg-raised p-4" style={nextRise()}>
            <p className="mb-2 text-xs text-muted">{dictionary.home.balancesTitle}</p>
            <div className="flex flex-col gap-2">
              {summary.data.balances.map((balance) => (
                <div key={balance.accountId} className="flex items-center justify-between text-sm">
                  <span>{balance.accountName}</span>
                  <span className="font-medium">{formatMoney(balance.balance, language)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StreakChip({ streak }: { streak: number }) {
  const dictionary = useDictionary();
  const previousStreak = useRef<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (previousStreak.current !== null && streak > previousStreak.current) {
      setCelebrate(true);
      hapticLightImpact();
      const timer = window.setTimeout(() => setCelebrate(false), 300);
      previousStreak.current = streak;
      return () => window.clearTimeout(timer);
    }
    previousStreak.current = streak;
  }, [streak]);

  return (
    <span
      aria-label={dictionary.home.streakLabel(streak)}
      className="rounded-full bg-raised px-2 py-0.5 text-xs font-semibold text-accent-fg"
    >
      🔥 <span className={`inline-block ${celebrate ? "zf-pop" : ""}`}>{streak}</span>
    </span>
  );
}

const LANGUAGE_CYCLE: Record<Language, Language> = { uz: "ru", ru: "en", en: "uz" };

function HeaderQuickControls({
  profile,
  settings,
}: {
  profile: UserProfile | undefined;
  settings: ReturnType<typeof useUpdateSettings>;
}) {
  const dictionary = useDictionary();
  const language = useLanguage();
  const themePreference = useThemePreference();
  const resolvedTheme = useResolvedTheme(themePreference);

  function toggleTheme() {
    if (!profile) return;
    const previous = themePreference;
    const next = resolvedTheme === "dark" ? "LIGHT" : "DARK";
    setThemePreference(next);
    settings.save({ themePreference: next }, "themePreference", () => setThemePreference(previous));
  }

  function cycleLanguage() {
    if (!profile) return;
    const previous = language;
    const next = LANGUAGE_CYCLE[language];
    setAuthState({ language: next });
    settings.save({ language: next }, "language", () => setAuthState({ language: previous }));
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={cycleLanguage}
        aria-label={dictionary.home.changeLanguage}
        className="flex h-8 min-w-8 items-center justify-center rounded-full bg-raised px-2 text-xs font-semibold text-muted"
      >
        {language.toUpperCase()}
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={dictionary.home.toggleTheme}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-raised text-muted"
      >
        {resolvedTheme === "dark" ? <SunIcon width={16} height={16} /> : <MoonIcon width={16} height={16} />}
      </button>
    </div>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
  const dictionary = useDictionary();
  const queryClient = useQueryClient();

  const dismissMutation = useMutation({
    mutationFn: () => dismissInsight(insight.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["insights"] }),
  });

  return (
    <div className="flex items-start gap-3 rounded-2xl bg-raised p-4">
      <span className="text-xl">{insight.icon}</span>
      <p className="flex-1 text-sm text-fg">{insight.text}</p>
      <button
        type="button"
        onClick={() => dismissMutation.mutate()}
        disabled={dismissMutation.isPending}
        aria-label={dictionary.insights.dismissLabel}
        className="text-muted disabled:opacity-50"
      >
        ✕
      </button>
    </div>
  );
}

function UpcomingPaymentsCard({ occurrences }: { occurrences: UpcomingOccurrence[] }) {
  const dictionary = useDictionary();
  const language = useLanguage();
  const today = todayKey();
  const tomorrow = shiftDateKey(today, 1);

  const pending = occurrences
    .filter((o) => o.status === "PENDING")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  if (pending.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl bg-raised p-4">
      <p className="mb-2 text-xs text-muted">{dictionary.recurring.homeCardTitle}</p>
      <div className="flex flex-col gap-2">
        {pending.map((occurrence) => {
          const dueSoon = occurrence.dueDate === today || occurrence.dueDate === tomorrow;
          return (
            <div key={occurrence.occurrenceId} className="flex items-center justify-between text-sm">
              <span className={dueSoon ? "text-warn" : "text-fg"}>{occurrence.ruleName}</span>
              <span className={`text-xs ${dueSoon ? "text-warn" : "text-muted"}`}>
                {formatMoney(occurrence.amount, language)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DebtsCard({ debts }: { debts: Debt[] }) {
  const dictionary = useDictionary();
  const language = useLanguage();

  return (
    <div className="rounded-2xl bg-raised p-4">
      <p className="mb-2 text-xs text-muted">{dictionary.debts.homeCardTitle}</p>
      <div className="flex flex-col gap-3">
        {debts.map((debt) => {
          const paidFraction = 1 - Number(debt.outstandingPrincipal) / Math.max(Number(debt.originalAmount), 1);
          return (
            <Link key={debt.id} to={`/debts/${debt.id}`} className="zf-press block">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="text-fg">{debt.name}</span>
                <span className="font-medium text-fg">{formatMoney(debt.outstandingPrincipal, language)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-selected"
                  style={{ width: `${Math.min(100, Math.max(0, paidFraction * 100))}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function StrategyCard() {
  const dictionary = useDictionary();
  const language = useLanguage();
  const strategyQuery = useQuery({
    queryKey: ["debts", "strategy", 0],
    queryFn: () => getDebtStrategy("0.00"),
  });

  if (!strategyQuery.data) {
    return null;
  }
  const { avalanche, snowball, recommended } = strategyQuery.data;

  return (
    <div className="rounded-2xl bg-raised p-4">
      <p className="mb-3 text-sm font-medium">{dictionary.debts.strategyTitle}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className={`rounded-xl p-3 ${recommended === "AVALANCHE" ? "bg-selected" : "bg-surface"}`}>
          <p className="text-xs text-fg">{dictionary.debts.strategyAvalanche}</p>
          <p className="mt-1 text-xs text-muted">
            {dictionary.debts.strategyInterestLabel}: {formatMoney(avalanche.totalInterest, language)}
          </p>
          {recommended === "AVALANCHE" ? (
            <p className="mt-1 text-xs font-semibold text-accent-fg">{dictionary.debts.strategyRecommended}</p>
          ) : null}
        </div>
        <div className={`rounded-xl p-3 ${recommended === "SNOWBALL" ? "bg-selected" : "bg-surface"}`}>
          <p className="text-xs text-fg">{dictionary.debts.strategySnowball}</p>
          <p className="mt-1 text-xs text-muted">
            {dictionary.debts.strategyInterestLabel}: {formatMoney(snowball.totalInterest, language)}
          </p>
          {recommended === "SNOWBALL" ? (
            <p className="mt-1 text-xs font-semibold text-accent-fg">{dictionary.debts.strategyRecommended}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + deltaDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function BudgetHeroCard({ data }: { data: TodayBudgetResponse }) {
  const dictionary = useDictionary();
  const language = useLanguage();

  if (!data.hasBudget) {
    return (
      <Link to="/plan" className="zf-press block rounded-2xl bg-raised p-4 text-center">
        <p className="text-sm font-medium">{dictionary.budget.setupTitle}</p>
        <p className="mt-1 text-xs font-semibold text-accent-fg">{dictionary.budget.setupCta}</p>
      </Link>
    );
  }

  const dailyAllowance = Number(data.dailyAllowance);
  const spentToday = Number(data.spentToday);
  const usedFraction = dailyAllowance > 0 ? spentToday / dailyAllowance : 1;

  return (
    <div className="rounded-2xl bg-raised p-4">
      <div className="flex items-center gap-4">
        <SemicircleGauge usedFraction={usedFraction} overspent={data.overspentToday} />
        <div className="flex-1">
          {data.overspentToday ? (
            <p className="font-heading text-lg font-semibold text-warn">
              {dictionary.budget.overspentLine(formatMoney(data.overspentAmount ?? "0.00", language))}
            </p>
          ) : (
            <p className="font-heading text-2xl font-semibold text-fg">
              <AnimatedNumber value={data.todayLeft ?? "0.00"} language={language} />
            </p>
          )}
          <p className="text-xs text-muted">
            {dictionary.budget.dailyAllowanceLabel} {formatMoney(data.dailyAllowance ?? "0.00", language)}
          </p>
        </div>
      </div>

      {data.forecastPositive ? (
        <p className="mt-2 text-xs text-warn">
          {dictionary.budget.forecastOverage(formatMoney(data.forecastOverage ?? "0.00", language))}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-surface p-2 text-center">
          <p className="text-xs text-muted">{dictionary.budget.todaySpentTile}</p>
          <p className="text-sm font-semibold">{formatMoney(data.spentToday ?? "0.00", language)}</p>
        </div>
        <div className="rounded-xl bg-surface p-2 text-center">
          <p className="text-xs text-muted">{dictionary.budget.tomorrowTile}</p>
          <p className="text-sm font-semibold">
            {data.tomorrowAllowance ? `≈ ${formatMoney(data.tomorrowAllowance, language)}` : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}

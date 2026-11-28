import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { AppRouter } from "./app/router";
import { Providers } from "./app/providers";
import { DebugPanel } from "./debug/DebugPanel";
import { OutsideTelegramScreen } from "./components/OutsideTelegramScreen";
import { getMe } from "./api/users";
import { useAuth } from "./auth/AuthProvider";
import { useDictionary } from "./i18n/dictionary";
import { NamePrompt } from "./screens/NamePrompt";
import { Onboarding } from "./screens/Onboarding";
import { Splash } from "./screens/Splash";
import { bootstrapTelegram, isRunningInTelegram } from "./telegram/sdk";
import { useAppTheme } from "./telegram/theme";
import { setThemePreference, useThemePreference } from "./telegram/themePreference";

type BootStatus = "checking" | "ready" | "error";

export function App() {
  const [inTelegram] = useState(isRunningInTelegram);
  const [status, setStatus] = useState<BootStatus>("checking");

  useEffect(() => {
    if (!inTelegram) {
      return;
    }
    bootstrapTelegram()
      .then(() => setStatus("ready"))
      .catch(() => setStatus("error"));
  }, [inTelegram]);

  if (!inTelegram) {
    return <OutsideTelegramScreen />;
  }

  if (status === "error") {
    return <GenericErrorScreen />;
  }

  if (status === "checking") {
    return <Splash />;
  }

  return (
    <Providers>
      <AppShell />
    </Providers>
  );
}

function AppShell() {
  const themePreference = useThemePreference();
  useAppTheme(themePreference);
  const auth = useAuth();
  const me = useQuery({ queryKey: ["me"], queryFn: getMe, enabled: auth.status === "ready" });

  useEffect(() => {
    if (me.data && me.data.themePreference !== themePreference) {
      setThemePreference(me.data.themePreference);
    }
    // Only re-sync when the backend value changes -- a local Profile change must not be
    // immediately overwritten by the stale `me` response still cached from before it saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data?.themePreference]);

  if (auth.status === "loading") {
    return <Splash />;
  }

  if (auth.status === "error") {
    return <GenericErrorScreen detail={auth.errorDetail} onRetry={auth.retry} />;
  }

  if (!auth.user?.displayName) {
    return <NamePrompt />;
  }

  if (me.isPending) {
    return <Splash />;
  }

  if (me.isError) {
    return <GenericErrorScreen onRetry={() => me.refetch()} />;
  }

  if (!me.data.onboardingCompleted) {
    return <Onboarding />;
  }

  return (
    <>
      <AppRouter />
      <DebugPanel />
    </>
  );
}

function GenericErrorScreen({ detail, onRetry }: { detail?: string | null; onRetry?: () => void }) {
  const dictionary = useDictionary();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-surface px-6 text-center text-fg">
      <p>{detail ?? dictionary.error.generic}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-accent px-6 py-2 font-semibold text-on-accent"
        >
          {dictionary.error.retry}
        </button>
      )}
    </div>
  );
}

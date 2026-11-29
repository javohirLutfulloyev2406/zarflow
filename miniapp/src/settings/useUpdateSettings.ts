import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/problemDetail";
import type { UpdateSettingsRequest, UserProfile } from "../api/types";
import { getMe, updateSettings } from "../api/users";
import { useDictionary } from "../i18n/dictionary";

export type SettingKey = keyof UpdateSettingsRequest;

const SAVED_FLAG_MS = 1500;
const ERROR_DISPLAY_MS = 4000;

/** PUT /users/me/settings always requires the full payload, so every save merges the one
 * changed field over the latest cached profile rather than sending a partial body. */
function mergePayload(base: UserProfile, overrides: Partial<UpdateSettingsRequest>): UpdateSettingsRequest {
  return {
    language: overrides.language !== undefined ? overrides.language : base.language,
    timezone: overrides.timezone !== undefined ? overrides.timezone : base.timezone,
    expectedMonthlyIncome:
      overrides.expectedMonthlyIncome !== undefined ? overrides.expectedMonthlyIncome : base.expectedMonthlyIncome,
    themePreference: overrides.themePreference !== undefined ? overrides.themePreference : base.themePreference,
  };
}

/**
 * One shared "save this setting now" flow for every /users/me/settings field: optimistic
 * update of the ["me"] query cache with rollback on failure, mutations serialized via a
 * shared scope so quick taps never race each other, and a single retry against a freshly
 * refetched profile after a 409 (optimistic-lock conflict) before giving up.
 */
export function useUpdateSettings() {
  const dictionary = useDictionary();
  const queryClient = useQueryClient();
  const [savedKeys, setSavedKeys] = useState<ReadonlySet<SettingKey>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const savedTimers = useRef(new Map<SettingKey, number>());
  const errorTimer = useRef<number | null>(null);

  useEffect(() => {
    const timers = savedTimers.current;
    return () => {
      for (const id of timers.values()) {
        window.clearTimeout(id);
      }
      if (errorTimer.current !== null) {
        window.clearTimeout(errorTimer.current);
      }
    };
  }, []);

  const mutation = useMutation({
    scope: { id: "settings" },
    mutationFn: (overrides: Partial<UpdateSettingsRequest>) => {
      const base = queryClient.getQueryData<UserProfile>(["me"]);
      if (!base) {
        return Promise.reject(new Error("No cached profile to update settings against"));
      }
      return updateSettings(mergePayload(base, overrides));
    },
  });

  function markSaved(key: SettingKey) {
    setSavedKeys((prev) => new Set(prev).add(key));
    const existing = savedTimers.current.get(key);
    if (existing !== undefined) {
      window.clearTimeout(existing);
    }
    const id = window.setTimeout(() => {
      setSavedKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      savedTimers.current.delete(key);
    }, SAVED_FLAG_MS);
    savedTimers.current.set(key, id);
  }

  function showError(message: string) {
    setError(message);
    if (errorTimer.current !== null) {
      window.clearTimeout(errorTimer.current);
    }
    errorTimer.current = window.setTimeout(() => {
      setError(null);
      errorTimer.current = null;
    }, ERROR_DISPLAY_MS);
  }

  function messageFor(err: unknown, key: SettingKey): string {
    if (err instanceof ApiError) {
      const fieldMessage = err.problem.errors?.find((fieldError) => fieldError.field === key)?.message;
      return fieldMessage ?? err.problem.detail ?? dictionary.profile.saveFailed;
    }
    return dictionary.profile.saveFailed;
  }

  /** Saves `overrides` (merged over the latest cached profile) and tags the result under
   * `key` for isSaved()/error feedback. `onRevert` restores any of the caller's own instant-
   * apply local state (e.g. the language/theme reactive stores) if the save ultimately fails. */
  async function save(overrides: Partial<UpdateSettingsRequest>, key: SettingKey, onRevert?: () => void) {
    setError(null);
    const base = queryClient.getQueryData<UserProfile>(["me"]);
    if (!base) {
      return;
    }
    queryClient.setQueryData<UserProfile>(["me"], { ...base, ...overrides });

    try {
      const updated = await mutation.mutateAsync(overrides);
      queryClient.setQueryData(["me"], updated);
      markSaved(key);
      return;
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 409) {
        queryClient.setQueryData(["me"], base);
        onRevert?.();
        showError(messageFor(err, key));
        return;
      }
    }

    // Conflict: someone else updated the profile since `base` was read -- refetch and retry once.
    let fresh: UserProfile;
    try {
      fresh = await getMe();
      queryClient.setQueryData(["me"], fresh);
    } catch {
      queryClient.setQueryData(["me"], base);
      onRevert?.();
      showError(dictionary.profile.saveFailed);
      return;
    }

    try {
      const updated = await mutation.mutateAsync(overrides);
      queryClient.setQueryData(["me"], updated);
      markSaved(key);
    } catch (err) {
      queryClient.setQueryData(["me"], fresh);
      onRevert?.();
      showError(messageFor(err, key));
    }
  }

  return {
    save,
    isSaved: (key: SettingKey) => savedKeys.has(key),
    isSaving: mutation.isPending,
    error,
  };
}

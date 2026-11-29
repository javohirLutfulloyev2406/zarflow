import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import { BottomNav } from "../components/BottomNav";
import { deleteTransaction } from "../api/transactions";
import type { Transaction } from "../api/types";
import { useDictionary } from "../i18n/dictionary";
import { QuickAddSheet } from "../screens/QuickAddSheet";
import { useBackButton } from "../telegram/useBackButton";

export interface TabsOutletContext {
  openEdit: (transaction: Transaction) => void;
}

const UNDO_WINDOW_MS = 5000;

export function TabsLayout() {
  useBackButton(false);
  const dictionary = useDictionary();
  const queryClient = useQueryClient();
  const location = useLocation();
  const [sheet, setSheet] = useState<{ editing?: Transaction } | null>(null);
  const [undoId, setUndoId] = useState<string | null>(null);

  useEffect(() => {
    if (!undoId) {
      return;
    }
    const timer = window.setTimeout(() => setUndoId(null), UNDO_WINDOW_MS);
    return () => window.clearTimeout(timer);
  }, [undoId]);

  function handleSaved(transactionId: string | null, wasEdit: boolean) {
    setSheet(null);
    if (transactionId && !wasEdit) {
      setUndoId(transactionId);
    }
  }

  async function handleUndo() {
    if (!undoId) {
      return;
    }
    const id = undoId;
    setUndoId(null);
    await deleteTransaction(id);
    queryClient.invalidateQueries({ queryKey: ["summary"] });
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
    queryClient.invalidateQueries({ queryKey: ["accounts"] });
  }

  const context: TabsOutletContext = {
    openEdit: (transaction) => setSheet({ editing: transaction }),
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        <div key={location.pathname} className="zf-fade h-full">
          <Outlet context={context} />
        </div>
      </div>
      <BottomNav onAddClick={() => setSheet({})} />
      {sheet ? (
        <QuickAddSheet
          editing={sheet.editing}
          onClose={() => setSheet(null)}
          onSaved={(id) => handleSaved(id, Boolean(sheet.editing))}
        />
      ) : null}
      {undoId ? (
        <div
          key={undoId}
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-40 overflow-hidden rounded-xl bg-raised shadow-lg"
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm text-fg">
            <span>{dictionary.quickAdd.savedToast}</span>
            <button type="button" onClick={handleUndo} className="font-semibold text-accent-fg">
              {dictionary.quickAdd.undo}
            </button>
          </div>
          <div
            className="zf-countdown-bar h-1 bg-accent"
            style={{ animationDuration: `${UNDO_WINDOW_MS}ms` }}
          />
        </div>
      ) : null}
    </div>
  );
}

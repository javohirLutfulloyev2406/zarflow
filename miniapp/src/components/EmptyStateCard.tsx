import type { ReactNode } from "react";

export function EmptyStateCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-raised p-4 text-sm text-fg">{children}</div>
  );
}

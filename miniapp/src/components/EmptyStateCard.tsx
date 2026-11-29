import type { ReactNode } from "react";

export type EmptyStateArt = "coins" | "chart" | "calendar" | "card" | "goal" | "default";

export function EmptyStateCard({ children, art = "default" }: { children: ReactNode; art?: EmptyStateArt }) {
  return (
    <div className="rounded-2xl bg-raised p-4 text-center text-sm text-fg">
      <EmptyStateArtwork art={art} />
      <p className="mt-3">{children}</p>
    </div>
  );
}

function EmptyStateArtwork({ art }: { art: EmptyStateArt }) {
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="mx-auto text-accent-fg"
    >
      {art === "coins" ? <CoinsArt /> : null}
      {art === "chart" ? <ChartArt /> : null}
      {art === "calendar" ? <CalendarArt /> : null}
      {art === "card" ? <CardArt /> : null}
      {art === "goal" ? <GoalArt /> : null}
      {art === "default" ? <DefaultArt /> : null}
    </svg>
  );
}

function CoinsArt() {
  return (
    <>
      <circle cx="38" cy="58" r="22" opacity="0.5" />
      <circle cx="58" cy="38" r="22" />
      <path d="M50 30 V46 M42 38 H58" opacity="0.6" />
    </>
  );
}

function ChartArt() {
  return (
    <>
      <path d="M20 76 V32" opacity="0.6" />
      <path d="M20 76 H76" opacity="0.6" />
      <path d="M30 64 V54" />
      <path d="M44 64 V40" />
      <path d="M58 64 V48" />
      <path d="M70 64 V30" />
    </>
  );
}

function CalendarArt() {
  return (
    <>
      <rect x="20" y="26" width="56" height="48" rx="8" />
      <path d="M20 42 H76" />
      <path d="M34 20 V30" />
      <path d="M62 20 V30" />
      <circle cx="48" cy="58" r="3" fill="currentColor" stroke="none" />
    </>
  );
}

function CardArt() {
  return (
    <>
      <rect x="18" y="30" width="60" height="40" rx="8" />
      <path d="M18 44 H78" />
      <path d="M30 58 H46" opacity="0.6" />
    </>
  );
}

function GoalArt() {
  return (
    <>
      <circle cx="48" cy="48" r="26" />
      <circle cx="48" cy="48" r="14" opacity="0.6" />
      <circle cx="48" cy="48" r="3" fill="currentColor" stroke="none" />
    </>
  );
}

function DefaultArt() {
  return (
    <>
      <rect x="24" y="24" width="48" height="48" rx="14" opacity="0.5" />
      <path d="M34 36 H62 L34 60 H62" />
    </>
  );
}

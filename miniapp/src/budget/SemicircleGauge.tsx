import { useEffect, useState } from "react";

const RADIUS = 36;
const CIRCUMFERENCE = Math.PI * RADIUS;
const TRACK_COLOR = "var(--zf-raised)";
const USED_COLOR = "var(--zf-success)";
const OVER_COLOR = "var(--zf-warn)";

/** usedFraction in [0,1]: how much of today's allowance has been spent. Fills left-to-right over
 * the top. Draws from empty on mount and animates to new values via the .zf-gauge-arc CSS
 * transition (motion.css) -- that transition is itself disabled under prefers-reduced-motion,
 * so no JS branch is needed here for that case. */
export function SemicircleGauge({ usedFraction, overspent }: { usedFraction: number; overspent: boolean }) {
  const clamped = Math.max(0, Math.min(1, usedFraction));
  const targetOffset = CIRCUMFERENCE * (1 - clamped);
  const color = overspent ? OVER_COLOR : USED_COLOR;
  const [offset, setOffset] = useState(CIRCUMFERENCE);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setOffset(targetOffset));
    return () => cancelAnimationFrame(raf);
  }, [targetOffset]);

  return (
    <svg width="80" height="48" viewBox="0 0 80 48" aria-hidden="true">
      <path d="M4 44 A36 36 0 0 1 76 44" fill="none" stroke={TRACK_COLOR} strokeWidth="8" strokeLinecap="round" />
      <path
        d="M4 44 A36 36 0 0 1 76 44"
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        strokeDashoffset={offset}
        className="zf-gauge-arc"
      />
    </svg>
  );
}

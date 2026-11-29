import { useEffect, useRef, useState } from "react";

import type { Language } from "../api/types";
import { formatMoney } from "../money/formatMoney";

const DURATION_MS = 700;

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Counts up/down from the previously displayed value to `value` (from 0 only on first mount).
 * Never used for lists or inputs -- just the handful of hero figures that benefit from it. */
export function AnimatedNumber({ value, language }: { value: string; language: Language }) {
  const [display, setDisplay] = useState(value);
  const displayedNumber = useRef(0);
  const hasMounted = useRef(false);

  useEffect(() => {
    const to = Number(value);
    const from = hasMounted.current ? displayedNumber.current : 0;
    hasMounted.current = true;

    if (!Number.isFinite(to) || prefersReducedMotion()) {
      const raf = requestAnimationFrame(() => {
        displayedNumber.current = Number.isFinite(to) ? to : 0;
        setDisplay(value);
      });
      return () => cancelAnimationFrame(raf);
    }

    let raf = 0;
    const start = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const current = from + (to - from) * easeOut(t);
      displayedNumber.current = current;
      setDisplay(current.toFixed(2));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{formatMoney(display, language)}</span>;
}

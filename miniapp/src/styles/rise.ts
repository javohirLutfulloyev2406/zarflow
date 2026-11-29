import type { CSSProperties } from "react";

const STAGGER_MS = 40;
const STAGGER_MAX_INDEX = 7;

function riseDelayStyle(index: number): CSSProperties {
  return { animationDelay: `${Math.min(index, STAGGER_MAX_INDEX) * STAGGER_MS}ms` };
}

/** Call once per screen render; each call to the returned function gives the next top-level
 * card its staggered .zf-rise animationDelay (see motion.css). Caps at 8 staggered items --
 * anything after that rises together with the 8th. */
export function createRiseStagger(): () => CSSProperties {
  let index = 0;
  return () => riseDelayStyle(index++);
}

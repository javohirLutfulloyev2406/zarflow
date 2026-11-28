/** Theme-aware brand colors for analytics charts, matching styles/tokens.css. Category donut
 * slices use each category's own `color` field instead — these are only for the
 * essential/discretionary bars, the calendar heatmap ramp, and trend arrows. */

export const ESSENTIAL_COLOR = "var(--zf-selected)";
export const DISCRETIONARY_COLOR = "var(--zf-accent)";
export const FALLBACK_CATEGORY_COLOR = "var(--zf-muted)";
export const HEATMAP_COLOR = "var(--zf-warn)";
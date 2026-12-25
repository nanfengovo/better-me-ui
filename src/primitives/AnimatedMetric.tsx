import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

/** A fixed, local motion token, not a per-reply or model-controlled timer. */
export const MOTION_TOKENS = Object.freeze({ metricDurationMs: 240 } as const);

export interface AnimatedMetricProps {
  /** Name of the value, not a live announcement. */
  label: string;
  /** The owner-accepted value. No intermediate frame is persisted or emitted. */
  value: number;
  unit?: string;
  locale?: string;
  /** Fixed display decimal places, from 0 through 6. */
  fractionDigits?: number;
  /** Reserve at least this many integer places, from 1 through 16. */
  reserveIntegerDigits?: number;
  /** "auto" respects the OS setting; "none" always disables interpolation. */
  motion?: "auto" | "none";
}

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function getReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  const query = window.matchMedia(MOTION_QUERY);
  // If we cannot observe a preference change, opt for static display.
  return typeof query.addEventListener !== "function" || query.matches;
}
const reducedOnServer = () => true;
function subscribeReducedMotion(notify: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(MOTION_QUERY);
  if (typeof query.addEventListener !== "function") return () => {};
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function assertMetric({ label, value, fractionDigits, reserveIntegerDigits, motion }: Required<Pick<AnimatedMetricProps,
  "label" | "value" | "fractionDigits" | "reserveIntegerDigits" | "motion">>) {
  if (typeof label !== "string" || !label.trim()) throw new Error("AnimatedMetric label is required");
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
    throw new Error("AnimatedMetric requires a finite value within safe numeric magnitude");
  }
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 6) {
    throw new Error("AnimatedMetric fractionDigits must be an integer from 0 to 6");
  }
  if (!Number.isInteger(reserveIntegerDigits) || reserveIntegerDigits < 1 || reserveIntegerDigits > 16) {
    throw new Error("AnimatedMetric reserveIntegerDigits must be an integer from 1 to 16");
  }
  if (motion !== "auto" && motion !== "none") throw new Error("Invalid AnimatedMetric motion");
}

/** Visual-only ease-out; no overshoot, no synthetic domain state. */
function useVisualValue(target: number, enabled: boolean) {
  const [display, setDisplay] = useState(target);
  const last = useRef(target);
  useLayoutEffect(() => {
    const start = last.current;
    let live = true;
    let frame: number | undefined;
    const update = (next: number) => {
      last.current = next;
      setDisplay(next);
    };
    if (!enabled || typeof window === "undefined" ||
      typeof window.requestAnimationFrame !== "function" || typeof window.cancelAnimationFrame !== "function" ||
      start === target) {
      update(target);
      return;
    }
    const ownerWindow = window;
    let origin: number | undefined;
    function step(timestamp: number) {
      if (!live) return;
      origin ??= timestamp;
      const t = Math.max(0, Math.min(1, (timestamp - origin) / MOTION_TOKENS.metricDurationMs));
      if (t === 1) {
        update(target);
        return;
      }
      const eased = 1 - (1 - t) ** 3;
      const interpolated = start * (1 - eased) + target * eased;
      update(Math.max(Math.min(start, target), Math.min(Math.max(start, target), interpolated)));
      frame = ownerWindow.requestAnimationFrame(step);
    }
    frame = ownerWindow.requestAnimationFrame(step);
    return () => {
      live = false;
      if (frame !== undefined) ownerWindow.cancelAnimationFrame(frame);
    };
  }, [target, enabled]);
  return enabled ? display : target;
}

/**
 * Passive metric with a decorative, time-bounded tween of accepted numeric values.
 * The accessible description is the current exact formatted prop, not the tween.
 * A reserve may grow on a larger accepted magnitude but never on a frame or a decrease.
 */
export function AnimatedMetric({
  label, value, unit, locale = "en-US", fractionDigits = 0, reserveIntegerDigits = 3, motion = "auto",
}: AnimatedMetricProps) {
  assertMetric({ label, value, fractionDigits, reserveIntegerDigits, motion });
  const number = value === 0 ? 0 : value;
  const formatter = useMemo(() => new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }), [locale, fractionDigits]);
  const integerDigits = useMemo(() => formatter.formatToParts(number)
    .filter(part => part.type === "integer")
    .reduce((count, part) => count + Array.from(part.value).length, 0), [formatter, number]);
  const requiredSlots = Math.max(integerDigits, reserveIntegerDigits);
  const [capacity, setCapacity] = useState(requiredSlots);
  if (requiredSlots > capacity) setCapacity(requiredSlots);
  const slots = Math.max(requiredSlots, capacity);
  // Format a signed reserve using the same locale and fixed fractional-place
  // policy. Tabular numerals stabilize digits; sizing is unrelated to each frame.
  const reserve = useMemo(() => formatter.format(-(slots === 16 ? Number.MAX_SAFE_INTEGER : 10 ** slots - 1)), [formatter, slots]);
  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, reducedOnServer);
  const display = useVisualValue(number, motion === "auto" && !reduced);
  const accepted = useMemo(() => formatter.format(number), [formatter, number]);

  return (
    <dl className="bm-ui-animated-metric">
      <dt className="bm-ui-metric-label">{label}</dt>
      <dd className="bm-ui-metric-value">
        <span className="bm-ui-metric-numerals" aria-hidden="true">
          <bdi className="bm-ui-metric-visual" aria-hidden="true">{formatter.format(display)}</bdi>
          <bdi className="bm-ui-metric-sizer" aria-hidden="true">{reserve}</bdi>
        </span>
        {unit && <span className="bm-ui-metric-unit" aria-hidden="true">{unit}</span>}
        <span className="bm-ui-metric-accepted"><bdi lang={formatter.resolvedOptions().locale}>{accepted}</bdi>{unit ? ` ${unit}` : ""}</span>
      </dd>
    </dl>
  );
}

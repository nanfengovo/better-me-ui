import type { ReactNode } from "react";
import { TrustedRadioItem } from "./TrustedRadioItem.js";

/** Scalar equality is deliberately type-preserving across renderer adapters. */
export type RadioValue = string | number;
export type RadioOption = Readonly<{
  value: RadioValue;
  label: string;
  description?: string;
  tone?: "neutral" | "good" | "bad";
  disabled?: boolean;
}>;
export type RadioOptionInput = RadioValue | RadioOption;
export type RadioProps = Readonly<{
  /** Accessible group label (defaults to "Options", or a localized adapter label). */
  label?: string;
  options: readonly RadioOptionInput[];
  value: RadioValue | null;
  onChange: (value: RadioValue) => void;
  disabled?: boolean;
  layout?: "column" | "grid";
}>;

function isValue(value: unknown): value is RadioValue {
  return typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
}

function normalize(input: RadioOptionInput): RadioOption {
  if (isValue(input)) return { value: input, label: String(input) };
  if (input && typeof input === "object" && !Array.isArray(input) &&
      isValue(input.value) && typeof input.label === "string" &&
      (input.description === undefined || typeof input.description === "string") &&
      (input.tone === undefined || ["neutral", "good", "bad"].includes(input.tone)) &&
      (input.disabled === undefined || typeof input.disabled === "boolean")) {
    return input;
  }
  throw new Error("Invalid Radio option");
}

function optionKey(value: RadioValue): string {
  return `${typeof value}:${value}`;
}

/**
 * Controlled, pure presentation adapter of TrustedRadioItem. The consumer owns
 * accepted selection and callbacks. This component grants no tools/network,
 * and never writes a task, persists state, or executes a source candidate.
 */
export function Radio({
  label,
  options,
  value,
  onChange,
  disabled = false,
  layout = "column",
}: RadioProps): ReactNode {
  if (value !== null && !isValue(value)) throw new Error("Radio value requires a finite scalar or null");
  if (label !== undefined && typeof label !== "string") throw new Error("Invalid Radio label");
  if (typeof onChange !== "function" || typeof disabled !== "boolean" || !["column", "grid"].includes(layout)) {
    throw new Error("Invalid Radio configuration");
  }
  const normalized = options.map(normalize);
  const keys = normalized.map(option => optionKey(option.value));
  if (new Set(keys).size !== keys.length) throw new Error("Radio options require unique scalar values");
  const selectedIndex = normalized.findIndex(option => option.value === value && !option.disabled);
  const tabIndex = selectedIndex >= 0 ? selectedIndex : normalized.findIndex(option => !option.disabled);
  const groupDisabled = disabled || tabIndex < 0;
  return (
    <div className="bm-ui-radio" data-slot="radio-group" role="radiogroup" aria-label={label?.trim() || "Options"} aria-disabled={groupDisabled}>
      {label && <div className="bm-ui-radio-label">{label}</div>}
      <div className="bm-ui-radio-list" data-layout={layout}>
        {normalized.map((option, index) => (
          <TrustedRadioItem
            key={keys[index]}
            className="bm-ui-radio-card"
            indicatorClassName="bm-ui-radio-dot"
            tone={option.tone}
            selected={option.value === value}
            tabStop={index === tabIndex}
            disabled={groupDisabled || Boolean(option.disabled)}
            onSelect={() => onChange(option.value)}
          >
            <span className="bm-ui-radio-copy">
              <span>{option.label}</span>
              {option.description && <span className="bm-ui-radio-desc">{option.description}</span>}
            </span>
          </TrustedRadioItem>
        ))}
      </div>
    </div>
  );
}

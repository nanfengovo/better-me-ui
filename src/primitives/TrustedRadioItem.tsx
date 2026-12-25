/** @jsxRuntime automatic */
import type { ReactNode, KeyboardEvent } from "react";

/**
 * Trusted host equivalent of shadcn/ui RadioGroupItem's controlled selection,
 * focus ring/indicator slots and keyboard navigation. Reference (MIT):
 * https://github.com/shadcn-ui/ui/blob/4c65c4d1f19c4bd08b52eb8f24e067fbe89a5da7/apps/v4/registry/new-york-v4/ui/radio-group.tsx
 *
 * No Radix runtime or generated React source is imported. The host's existing
 * semantic CSS paints the respective surface, and the caller's accepted
 * projection owns selection; this component never mutates model state.
 */
export function TrustedRadioItem({
  selected,
  tabStop,
  disabled,
  preserveFocusWhenDisabled = false,
  className,
  indicatorClassName,
  tone,
  onSelect,
  children,
}: {
  selected: boolean;
  tabStop: boolean;
  disabled: boolean;
  /** An in-flight Program UI transition must not destroy the focused item. */
  preserveFocusWhenDisabled?: boolean;
  className: string;
  indicatorClassName: string;
  tone?: string;
  onSelect: () => void;
  children: ReactNode;
}) {
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    const group = event.currentTarget.closest('[role="radiogroup"]');
    const options = Array.from(group?.querySelectorAll<HTMLButtonElement>('button[role="radio"]') ?? [])
      .filter((button) => button.closest('[role="radiogroup"]') === group && !button.disabled && button.getAttribute("aria-disabled") !== "true");
    const index = options.indexOf(event.currentTarget);
    if (index < 0 || !options.length) return;
    event.preventDefault();
    const key = event.key;
    const next = key === "Home" ? options[0] : key === "End" ? options.at(-1)
      : options[(index + (key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1) + options.length) % options.length];
    if (!next) return;
    next.focus();
    // Route through the same audited local action as a pointer selection.
    if (next !== event.currentTarget) next.click();
  }
  return (
    <button
      type="button"
      role="radio"
      className={className}
      data-slot="radio-group-item"
      data-tone={tone}
      aria-checked={selected}
      aria-disabled={disabled}
      // Native disabled items are removed from the tab order. Program UI
      // keeps its previous focus during pending/stale accepted projections.
      disabled={disabled && !preserveFocusWhenDisabled}
      tabIndex={tabStop && (!disabled || preserveFocusWhenDisabled) ? 0 : -1}
      onClick={() => { if (!disabled) onSelect(); }}
      onKeyDown={navigate}
    >
      <span className={indicatorClassName} data-slot="radio-group-indicator" aria-hidden="true" />
      {children}
    </button>
  );
}

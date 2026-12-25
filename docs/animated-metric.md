# AnimatedMetric · local 0.1.0-alpha.1 candidate

This original component was prepared against public 0.1.0-alpha.0 source c59652a2573eb435013d304ebb6f463f94154da9 and merged locally atop verification-only CI baseline 3b0e99a6eed2ee98ebbbeee860dc4ab332b0dcf6. This new API is a local candidate, not a published package, not an installed BetterMe dependency, and not a substitute for host validation. Before publication, retain the separately reviewed CI workflow path in the exact release allowlist and run its receipt against the actual candidate SHA. No new runtime dependency, license, or upstream implementation was copied.

## Usage

```tsx
import { AnimatedMetric, radioThemeVariables } from "@better-me/ui";
import "@better-me/ui/animated-metric.css";

<section style={radioThemeVariables("graphite", "dark")}>
  <AnimatedMetric
    label="Balance change"
    value={acceptedBalance}
    unit="EUR"
    locale="de-DE"
    fractionDigits={2}
    reserveIntegerDigits={4}
  />
</section>
```

Use the approved value from a consumer, projection, or observed computation. The example variable `acceptedBalance` is held by that consumer; the component never reads a provider, store, user data, or the network and does not dispatch any event. `examples/AnimatedMetricStory.tsx` is a synthetic interactive controlled story.

## Design and lifecycle

- Visual interpolation is eased and monotonic, uses the 240ms fixed local token, and finishes at the latest accepted value. It restarts from its last visual value on rapid updates; the previous frame callback is cancelled before starting a new loop, and unmount or reduced-motion switches cancel in-flight work.
- The accessibility tree receives the final formatted accepted number immediately, with the metric's label and unit. Decorative intermediate text and the sizing sample are aria-hidden. It deliberately avoids a live region; an application may provide separate meaningful event feedback outside this component.
- Formatting uses `Intl.NumberFormat`, a deterministic en-US default, fixed fractional digits 0–6, and finite value magnitude at most MAX_SAFE_INTEGER. Units are literal labels, not implicit currency/measurement conversions; format labels with the app's own localization. Invalid props are rejected.
- Tabular numerals and an intrinsic, locale-formatted signed reserve keep size independent of animation frames; the reserve grows only for a larger accepted magnitude. Use reserveIntegerDigits (1–16) to avoid width changes within expected ranges. A font with tabular numeral support is recommended; actual font and narrow-pane layout require browser QA. Format/locale changes or a larger-than-reserved accepted magnitude may change layout, and changing locale doesn't pretend to be a numeric transition.
- Use `motion="none"` for high-rate telemetry, dragging or scrubbing; never override OS reduced-motion. A missing motion/animation capability falls back to the accepted value.
- Scope existing text and muted text semantic tokens to the consumer. There are no hard-coded app themes or global CSS changes.

The JSON-only manifest `@better-me/ui/catalog/animated-metric.json` describes candidate/proposed adapters and an interactive local story. It has no host action event, no arbitrary code import, and no runtime install authority. L1.5/Program UI integration remains proposed; A2UI/L2/MCP remain unmapped. Existing catalog.json continues to refer to Radio for compatibility. The new CSS is an explicit subpath, leaving existing radio-only imports unchanged.

## Validation

`pnpm install --offline --ignore-scripts --frozen-lockfile` from the audited cache, `pnpm typecheck`, `pnpm test`, and `pnpm check:release` exercise the actual candidate. The focused deterministic DOM tests use real React StrictMode, an injected RAF clock, and a reduced-motion signal. They cover accessibility state, positive/negative fractional numbers, locale formatting, resizing reserve, rapid updates, exact final value, reduced-motion changes, unmount, and actual story controls. They are not latest model quality, full application, or all protocol validation.

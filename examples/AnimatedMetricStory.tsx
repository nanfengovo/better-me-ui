import { useState, type CSSProperties } from "react";
import { AnimatedMetric } from "../src/primitives/AnimatedMetric.js";
import { radioThemeVariables, type WorkspaceAppearance, type WorkspaceThemeId } from "../src/themes/index.js";

/** Controlled local story, synthetic data and no host or model events. */
export function AnimatedMetricStory({ theme = "graphite", appearance = "dark", locale = "en-US" }:
  { theme?: WorkspaceThemeId; appearance?: WorkspaceAppearance; locale?: string } = {}) {
  const [value, setValue] = useState(-123.45);
  return (
    <section style={radioThemeVariables(theme, appearance) as CSSProperties}>
      <AnimatedMetric label="Balance change" value={value} unit="EUR" locale={locale} fractionDigits={2} reserveIntegerDigits={4}/>
      <button type="button" onClick={() => setValue(current => current < 0 ? 1475.2 : -123.45)}>Toggle sample balance</button>
    </section>
  );
}

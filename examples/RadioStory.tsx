import { useState, type CSSProperties } from "react";
import { Radio, type RadioValue } from "../src/primitives/Radio.js";
import { radioThemeVariables, type WorkspaceAppearance, type WorkspaceThemeId } from "../src/themes/index.js";

/** Synthetic story with genuine state; no user/profile data or model calls. */
export function RadioStory({ theme = "graphite", appearance = "dark" }: { theme?: WorkspaceThemeId; appearance?: WorkspaceAppearance }) {
  const [answer, setAnswer] = useState<RadioValue>("a");
  return (
    <section style={radioThemeVariables(theme, appearance) as CSSProperties}>
      <Radio label="Choose one" value={answer} onChange={setAnswer} layout="grid"
        options={[
          { value: "a", label: "Option A", description: "Synthetic fixture" },
          { value: "b", label: "Option B", description: "Second choice" },
          { value: "c", label: "Option C", disabled: true },
        ]}
      />
      <output aria-label="Current selection">{answer}</output>
    </section>
  );
}

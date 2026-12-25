import test from "node:test";
import assert from "node:assert/strict";
import { WORKSPACE_THEMES, WORKSPACE_THEME_IDS, WORKSPACE_COLOR_KEYS, getWorkspaceTheme, parseWorkspaceTheme, workspaceThemeVariables, radioThemeVariables } from "../dist/src/themes/index.js";

test("exactly four safe built-in themes, light and dark; projection isolated and immutable", () => {
  assert.deepEqual(WORKSPACE_THEMES.map(theme=>theme.id), WORKSPACE_THEME_IDS);
  assert.equal(WORKSPACE_THEMES.length, 4);
  for (const key of WORKSPACE_THEME_IDS) {
    const theme = getWorkspaceTheme(key);
    for (const appearance of ["light","dark"]) {
      assert.equal(Object.keys(theme[appearance]).length, WORKSPACE_COLOR_KEYS.length);
      const css = radioThemeVariables(key, appearance);
      assert.equal(css["--ui-accent"], theme[appearance].accent);
      assert.equal(css["--ui-text"],theme[appearance].text);
      assert.ok(Object.isFrozen(css));
      const workspace = workspaceThemeVariables(key,appearance);
      assert.equal(workspace["--workspace-focus"], css["--ui-focus"]);
    }
  }
  assert.equal(getWorkspaceTheme("unknown").id,"atelier");
});

test("strict palette rejection rather than arbitrary CSS interpolation", () => {
  const valid = structuredClone(WORKSPACE_THEMES[0]);
  assert.deepEqual(parseWorkspaceTheme(valid), WORKSPACE_THEMES[0]);
  valid.light.accent = "url(https://invalid.example)";
  assert.throws(()=>parseWorkspaceTheme(valid), /Invalid workspace theme/);
  const changed = structuredClone(WORKSPACE_THEMES[0]);
  changed.dark.attack = "#ffffff";
  assert.throws(()=>parseWorkspaceTheme(changed), /Invalid workspace theme/);
  const locale = structuredClone(WORKSPACE_THEMES[0]);
  locale.name.en = "";
  assert.throws(()=>parseWorkspaceTheme(locale), /Invalid workspace theme/);
  assert.throws(()=>radioThemeVariables("atelier","untrusted"), /Invalid appearance/);
});

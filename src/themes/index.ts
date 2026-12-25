export {
  DEFAULT_WORKSPACE_THEME_ID,
  WORKSPACE_COLOR_KEYS,
  WORKSPACE_THEME_IDS,
  WORKSPACE_THEMES,
  getWorkspaceTheme,
  isWorkspaceThemeId,
  parseWorkspaceTheme,
  workspaceThemeVariables,
} from "./workspace-theme.js";
export type { WorkspaceThemeId, WorkspaceAppearance, WorkspaceColorKey, WorkspacePalette, WorkspaceTheme } from "./workspace-theme.js";
import {
  workspaceThemeVariables,
  type WorkspaceAppearance,
} from "./workspace-theme.js";

const RADIO_SEMANTIC_COLORS = [
  "surface", "surface-raised", "border", "border-strong", "text",
  "text-muted", "accent", "accent-soft", "focus", "danger", "danger-soft",
] as const;

/**
 * Pure scope-local token projection. Apply only to a trusted preview/renderer
 * container (e.g. style={radioThemeVariables(...)}); no document/global writes.
 */
export function radioThemeVariables(theme: unknown, appearance: WorkspaceAppearance): Readonly<Record<string, string>> {
  if (appearance !== "light" && appearance !== "dark") throw new Error("Invalid appearance");
  const variables = workspaceThemeVariables(theme, appearance);
  const projected: Record<string, string> = { ...variables };
  for (const key of RADIO_SEMANTIC_COLORS) {
    projected[`--ui-${key}`] = variables[`--workspace-${key}`]!;
  }
  // These are the original catalog status tokens, not owner editable CSS.
  projected["--ui-good"] = appearance === "dark" ? "#6ee7b7" : "#0f8a62";
  projected["--ui-good-soft"] = appearance === "dark" ? "rgba(16, 185, 129, 0.16)" : "rgba(16, 185, 129, 0.12)";
  return Object.freeze(projected);
}

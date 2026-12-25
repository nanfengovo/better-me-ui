import { readFile, readdir, lstat } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url);
const allowedSourceFiles = [
  ".github/workflows/ci.yml",".gitignore","LICENSE","NOTICE","README.md","package.json","pnpm-lock.yaml","pnpm-workspace.yaml","tsconfig.json",
  "examples/RadioStory.tsx","licenses/shadcn-MIT.txt",
  "scripts/copy-assets.mjs","scripts/check-release.mjs",
  "src/index.ts","src/catalog/index.ts","src/catalog/radio.manifest.json","src/catalog/provenance.json",
  "src/primitives/Radio.tsx","src/primitives/TrustedRadioItem.tsx","src/styles/radio.css",
  "src/themes/index.ts","src/themes/workspace-theme.ts","src/themes/workspace-theme.json",
  "tests/radio.test.mjs","tests/themes.test.mjs",
  "docs/animated-metric.md","examples/AnimatedMetricStory.tsx",
  "src/primitives/AnimatedMetric.tsx","src/styles/animated-metric.css","src/catalog/animated-metric.manifest.json",
  "tests/animated-metric.test.mjs",
];
const ignoredTop = new Set([".git","node_modules","dist",".pack"]);
const observed = [];
async function walk(relative = "") {
  for (const entry of await readdir(new URL(relative ? `${relative}/` : ".",root),{withFileTypes:true})) {
    if (!relative && ignoredTop.has(entry.name)) continue;
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    assert.equal((await lstat(new URL(path,root))).isSymbolicLink(),false,`Symlink excluded: ${path}`);
    if (entry.isDirectory()) await walk(path);
    else observed.push(path);
  }
}
await walk();
assert.deepEqual(observed.sort(), allowedSourceFiles.slice().sort(), "Unexpected or missing source path");
const risks = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(?:sk-proj-|ghp_|github_pat_)[A-Za-z0-9_-]{12,}/,
  /AKIA[A-Z0-9]{16}/,
  /\/Users\/[^\s/]+\//,
];
const entries = [];
for (const path of observed) {
  const bytes = await readFile(new URL(path, root));
  assert.ok(!bytes.includes(0), "Binary file blocked: "+path);
  if (path !== "scripts/check-release.mjs") {
    for (const risk of risks) assert.ok(!risk.test(bytes.toString("utf8")), "Potential secret/personal path: "+path);
  }
  entries.push({path, sha256:createHash("sha256").update(bytes).digest("hex"), bytes:bytes.length});
}
const pkg = JSON.parse(await readFile(new URL("package.json",root),"utf8"));
assert.equal(pkg.private,true,"Local release candidate must remain private until explicitly approved");
assert.equal(pkg.license,"Apache-2.0");
console.log(JSON.stringify({sourcePaths:observed.length, scan:"bounded whitelist and common secret signatures; not a full audit", entries},null,2));

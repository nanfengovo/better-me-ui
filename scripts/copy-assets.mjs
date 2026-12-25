import { mkdir, copyFile } from "node:fs/promises";
for (const path of ["src/themes/workspace-theme.json", "src/catalog/radio.manifest.json", "src/catalog/provenance.json", "src/styles/radio.css"]) {
  const destination = new URL(`../dist/${path}`, import.meta.url);
  await mkdir(new URL(".", destination), { recursive: true });
  await copyFile(new URL(`../${path}`, import.meta.url), destination);
}

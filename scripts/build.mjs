// Build one project: run the project's Vite build, then copy its artifacts
// into the built tree (byte-exact) so one dist dir holds the site and the
// downloads. Publishing is scripts/publish.mjs.

import { cp, mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

const project = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!project) {
  console.error("usage: build.mjs <project>");
  process.exit(1);
}
const projectDir = path.join(root, "projects", project);
const siteDir = path.join(projectDir, "site");
const dist = path.join(projectDir, "dist");

// 0. A generated project: run its generator first (contracts -> pages from the
//    Forge ABIs). `project.json` may name a `generate` script.
const projectMeta = JSON.parse(await readFile(path.join(projectDir, "project.json"), "utf8"));
if (projectMeta.generate) {
  execFileSync(process.execPath, [path.join(here, projectMeta.generate)], { stdio: "inherit" });
}

// 1. Vite build (the site dir owns its vite.config.js; outDir is ../dist).
// Call vite's JS entry directly: in this workspace node_modules is symlinked,
// so `npx vite` does not find the binary.
const viteBin = path.join(siteDir, "node_modules", "vite", "bin", "vite.js");
execFileSync(process.execPath, [viteBin, "build"], { cwd: siteDir, stdio: "inherit" });

// 2. Copy artifacts into dist, byte-exact.
const artifactsDir = path.join(projectDir, "artifacts");
try {
  await stat(artifactsDir);
  await mkdir(path.join(dist, "floret"), { recursive: true });
  await cp(artifactsDir, dist, { recursive: true });
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}
console.log(`built ${project} -> ${dist}`);

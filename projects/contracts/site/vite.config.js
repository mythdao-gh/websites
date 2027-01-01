import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { readdirSync, existsSync } from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.join(here, "..");  // projects/contracts
const site = here;

// Every generated page is a Vite entry (multi-page), plus the index.
function pages() {
  const dir = path.join(site, "pages");
  const out = {};
  if (existsSync(path.join(site, "index.html"))) out.index = path.join(site, "index.html");
  if (existsSync(path.join(site, "swap.html"))) out.swap = path.join(site, "swap.html");
  if (existsSync(path.join(site, "clearsign.html"))) out.clearsign = path.join(site, "clearsign.html");
  if (!existsSync(dir)) return out;
  for (const proj of readdirSync(dir, { withFileTypes: true })) {
    if (!proj.isDirectory()) continue;
    for (const f of readdirSync(path.join(dir, proj.name))) {
      if (f.endsWith(".html")) {
        out[`p/${proj.name}/${f.slice(0, -5)}`] = path.join(dir, proj.name, f);
      }
    }
  }
  return out;
}

export default defineConfig({
  root: site,
  base: "./",
  build: {
    outDir: path.join(projectDir, "dist"),
    emptyOutDir: true,
    rollupOptions: { input: pages() },
  },
  publicDir: path.join(site, "public"),
});

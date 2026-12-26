import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

// The site is published under a subpath (`/floret/` on the shared gateway,
// and `<cid>/floret/` under IPFS). `base` is relative so one build works at
// both roots and under a subpath. Multi-page: the landing page and the
// download page are separate HTML entries.
export default defineConfig({
  root: here,
  base: "./",
  build: {
    outDir: path.join(root, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.join(here, "index.html"),
        download: path.join(here, "download.html"),
      },
    },
  },
  // `public/` is copied verbatim: the service worker and the client are NOT
  // processed by the bundler (a SW must stay a plain script at a fixed URL).
  publicDir: path.join(here, "public"),
});

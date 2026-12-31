#!/usr/bin/env node
// Generate the contract mini-frontend pages from the Forge build output.
//
//   node scripts/gen-contracts.mjs [--eth ../eth] [--out projects/contracts/site]
//
// For every `<repo>/out/<File>.sol/<Name>.json` where the contract is declared
// under `<repo>/src/**` (i.e. a repo source contract, not a lib/mock/interface),
// write:
//   pages/<repo>/<Name>.json   the descriptor: { project, name, abi, source }
//   pages/<repo>/<Name>.html   the page shell (loads the shared runtime)
// and an index of all of them at pages/index.json + index.html.
//
// Everything is static: the pages are plain HTML + one JSON blob each, so the
// built site works at any subpath or IPFS CID.

import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.join(here, "..");
const get = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i >= 0 ? process.argv[i + 1] : d;
};
const ethRoot = path.resolve(get("eth", path.join(websiteRoot, "..", "eth")));
const deployRoot = path.resolve(get("deploy", path.join(websiteRoot, "..", "deploy")));
const outRoot = path.resolve(get("out", path.join(websiteRoot, "projects", "contracts", "site")));

// The repos that hold contracts. Each maps to a project name used on the site.
const REPOS = [
  "account", "attest", "auth", "autolift", "escrow", "fakeable", "flow",
  "governance", "guard", "markets", "refuje", "sc", "sphinc-wallet", "wots",
  "batchcalls", "messaging", "swap",
];

// Extra contract roots outside eth/ (`--root <path>` or these defaults):
// { project, dir } — `dir` holds src/ and out/ (or a foundry.toml).
const EXTRA_ROOTS = [
  { project: "prawna", dir: path.join(websiteRoot, "..", "prawna", "contracts") },
  { project: "deploy", dir: path.join(websiteRoot, "..", "deploy", "contracts") },
];

/** The repo's Solidity src roots: `src/` or the foundry.toml `src` value. */
async function srcRoots(repoDir) {
  const roots = [];
  if (existsSync(path.join(repoDir, "src"))) roots.push(path.join(repoDir, "src"));
  // a repo whose foundry.toml lives in a subdir (batchcalls/solidity, messaging)
  const candidates = [repoDir, path.join(repoDir, "solidity")];
  for (const c of candidates) {
    if (!existsSync(path.join(c, "foundry.toml"))) continue;
    try {
      const toml = await readFile(path.join(c, "foundry.toml"), "utf8");
      const m = toml.match(/^\s*src\s*=\s*"([^"]+)"/m);
      if (m) {
        const r = path.resolve(c, m[1]);
        if (!roots.includes(r) && existsSync(r)) roots.push(r);
      }
    } catch { /* ignore */ }
  }
  return roots;
}

// Names that are test/lib/mock scaffolding, not a contract surface.
const SKIP = /^(Mock|Test|Reference|.*Test$|.*Script$|Std|console|safeconsole|Input|Output|.*Harness$|.*Helper$)/;

const DECL = /^\s*(?:abstract\s+)?contract\s+([A-Za-z_][A-Za-z0-9_]*)/gm;

/** Contract names declared under `<repo>/src` (any .sol file). */
async function declaredContracts(repoDir) {
  const declared = new Map();
  const walk = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.name.endsWith(".sol")) {
        const txt = await readFile(p, "utf8");
        for (const m of txt.matchAll(DECL)) declared.set(m[1], path.relative(repoDir, p));
      }
    }
  };
  for (const root of await srcRoots(repoDir)) await walk(root);
  return declared;
}

/** The canonical deployment registry (mythdao-gh/deploy canonical.json), slimmed. */
async function canonicalRegistry() {
  try {
    const reg = JSON.parse(await readFile(path.join(deployRoot, "canonical.json"), "utf8"));
    const out = {};
    for (const [key, e] of Object.entries(reg.contracts ?? {})) {
      out[key] = { address: e.address, chainIds: e.chainIds ?? [], pending: Boolean(e.pending), name: e.name ?? key };
    }
    return out;
  } catch {
    return {};
  }
}

async function main() {
  const descriptors = [];
  const pagesDir = path.join(outRoot, "pages");
  await rm(path.join(pagesDir, "..", "pages"), { recursive: true, force: true });
  await mkdir(pagesDir, { recursive: true });

  const all = [
    ...REPOS.map((n) => ({ project: n, dir: path.join(ethRoot, n) })),
    ...EXTRA_ROOTS.filter((e) => existsSync(e.dir)),
  ];
  for (const { project: repo, dir: repoDir } of all) {
    const outDir = [path.join(repoDir, "out"), path.join(repoDir, "solidity", "out"), path.join(repoDir, "contracts", "out")]
      .find((d) => existsSync(d)) ?? path.join(repoDir, "out");
    if (!existsSync(outDir)) { console.error(`skip ${repo}: no out/ (run forge build)`); continue; }
    const roots = await srcRoots(repoDir);
    if (roots.length === 0) { console.error(`skip ${repo}: no src root`); continue; }
    const declared = await declaredContracts(repoDir);
    if (!declared.size) { console.error(`skip ${repo}: no contracts under src/`); continue; }

    const written = new Set();
    const files = (await readdir(outDir, { withFileTypes: true })).filter((e) => e.isDirectory() && e.name.endsWith(".sol"));
    for (const f of files) {
      const jsonPath = path.join(outDir, f.name, `${f.name.slice(0, -4)}.json`);
      const name = f.name.slice(0, -4);
      if (!declared.has(name)) continue;
      if (SKIP.test(name)) continue;
      if (written.has(name)) continue;
      let art;
      try { art = JSON.parse(await readFile(jsonPath, "utf8")); } catch { continue; }
      if (!Array.isArray(art.abi) || art.abi.length === 0) continue;
      const bc = art.bytecode?.object ?? art.bytecode;
      if (!bc || bc === "0x") continue; // abstract/interface: an ABI with no deployable code

      const abi = art.abi.filter((x) => x.type !== "constructor");
      const dir = path.join(pagesDir, repo);
      await mkdir(dir, { recursive: true });
      const descriptor = {
        project: repo,
        name,
        source: declared.get(name),
        abi,
        summary: `${abi.filter((x) => x.type === "function").length} functions`,
      };
      await writeFile(path.join(dir, `${name}.json`), JSON.stringify(descriptor, null, 1) + "\n");
      await writeFile(path.join(dir, `${name}.html`), pageHtml(repo, name, descriptor));
      descriptors.push({ project: repo, name, summary: descriptor.summary });
      written.add(name);
    }
    console.error(`${repo}: ${written.size} contracts`);
  }

  await writeFile(path.join(outRoot, "canonical.json"), JSON.stringify(await canonicalRegistry(), null, 1) + "\n");
  await writeFile(path.join(pagesDir, "index.json"), JSON.stringify(descriptors, null, 1) + "\n");
  await writeFile(path.join(pagesDir, "index.html"), indexHtml(descriptors));
  // also the site root so `/contracts/` opens the list directly
  await writeFile(path.join(outRoot, "index.html"), indexHtml(descriptors, "./src/mini.js", "./style.css"));
  console.error(`total: ${descriptors.length} contract pages -> ${pagesDir}`);
}

/** One contract page shell: loads the shared runtime + the descriptor. */
function pageHtml(project, name, descriptor) {
  const title = `${name} — ${project} contract`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="../../style.css" />
  </head>
  <body>
    <main id="root"></main>
    <script type="module">
      import { renderContractPage } from "../../src/mini.js";
      const descriptor = ${JSON.stringify(descriptor)};
      renderContractPage(document.getElementById("root"), descriptor);
    </script>
  </body>
</html>
`;
}

/** The index page: all contracts grouped by repo. */
function indexHtml(descriptors, miniSrc = "../src/mini.js", css = "./style.css") {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>mythdao contracts — mini frontends</title>
    <link rel="stylesheet" href="${css}" />
  </head>
  <body>
    <main id="root"></main>
    <script type="module">
      import { renderIndex } from "${miniSrc}";
      const descriptors = ${JSON.stringify(descriptors)};
      renderIndex(document.getElementById("root"), descriptors, {
        title: "mythdao contracts",
        description: "${descriptors.length} mini frontends, one page per contract, generated from the Forge ABIs.",
      });
    </script>
  </body>
</html>
`;
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

main().catch((e) => { console.error(e); process.exit(1); });

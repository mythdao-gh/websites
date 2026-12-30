// Tests for the contract-page generator: the descriptor shape it writes and the
// index/pages it produces. Runs the generator against the real ../eth out/ when
// present (the workspace always has it), else asserts the generator exits
// cleanly on an empty tree.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..", "..");
const ethRoot = path.join(root, "..", "eth");
const gen = path.join(root, "scripts", "gen-contracts.mjs");

test("gen-contracts writes one descriptor + page per src contract", () => {
  const out = mkdtempSync(path.join(tmpdir(), "mini-"));
  try {
    execFileSync(process.execPath, [gen, "--eth", ethRoot, "--out", out], { stdio: "pipe" });
    const pages = path.join(out, "pages");
    assert.ok(existsSync(path.join(pages, "index.html")), "index page");
    assert.ok(existsSync(path.join(out, "index.html")), "site-root index");
    const index = JSON.parse(readFileSync(path.join(pages, "index.json"), "utf8"));
    assert.ok(index.length > 20, `expected many contracts, got ${index.length}`);

    // every descriptor has a real ABI and a project/name; the page exists
    for (const d of index) {
      const j = JSON.parse(readFileSync(path.join(pages, d.project, `${d.name}.json`), "utf8"));
      assert.ok(Array.isArray(j.abi) && j.abi.some((x) => x.type === "function"), `${d.name}: abi`);
      assert.equal(j.project, d.project);
      assert.equal(j.name, d.name);
      assert.ok(existsSync(path.join(pages, d.project, `${d.name}.html`)), `${d.name}: page`);
    }

    // known contracts appear, test/lib scaffolding does not
    const names = new Set(index.map((d) => d.name));
    for (const n of ["AttestationHub", "GovernanceExecutor", "EventFactory", "PpoiEscrow", "WotsCAccount", "Cell", "Resolver"]) {
      assert.ok(names.has(n), `missing ${n}`);
    }
    for (const n of ["MockERC20", "MockZirenTerminal", "StdStyle", "console"]) {
      assert.ok(!names.has(n), `scaffolding leaked: ${n}`);
    }

    // the canonical registry snapshot comes from ../deploy
    const canon = JSON.parse(readFileSync(path.join(out, "canonical.json"), "utf8"));
    assert.ok(canon.multicall3?.address, "canonical multicall3");
    assert.equal(canon["ziren.compactShrink.keccak@5f6b89a"].pending, true, "pending Ziren entry");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("gen-contracts exits cleanly with no eth out/", () => {
  const out = mkdtempSync(path.join(tmpdir(), "mini-empty-"));
  const emptyEth = mkdtempSync(path.join(tmpdir(), "mini-eth-"));
  try {
    execFileSync(process.execPath, [gen, "--eth", emptyEth, "--out", out], { stdio: "pipe" });
    const index = JSON.parse(readFileSync(path.join(out, "pages", "index.json"), "utf8"));
    // no eth-derived projects (the extra roots outside eth/ may still contribute)
    const ethProjects = index.filter((d) => d.project !== "prawna" && d.project !== "deploy");
    assert.deepEqual(ethProjects, []);
  } finally {
    rmSync(out, { recursive: true, force: true });
    rmSync(emptyEth, { recursive: true, force: true });
  }
});

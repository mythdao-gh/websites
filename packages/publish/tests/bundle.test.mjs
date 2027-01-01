import test from "node:test";
import assert from "node:assert/strict";
import { bundleFiles, unbundleFiles, splitBundle, sha256, hex, PIECE_BYTES, ONCHAIN_MAX_BYTES } from "../src/index.js";

const enc = (s) => new TextEncoder().encode(s);

test("bundle is deterministic and order-independent over the file list", () => {
  const files = [
    { path: "index.html", bytes: enc("<h1>hi</h1>") },
    { path: "assets/app.js", bytes: enc("console.log(1)") },
    { path: "style.css", bytes: enc("body{}") },
  ];
  const a = bundleFiles(files);
  const b = bundleFiles([...files].reverse());
  assert.equal(a.rootHex, b.rootHex);
  assert.deepEqual(a.bytes, b.bytes);
  assert.equal(a.rootHex, "0x" + hex(sha256(a.bytes)));
});

test("bundle round-trips the files", () => {
  const files = [
    { path: "index.html", bytes: enc("<h1>hi</h1>") },
    { path: "assets/app.js", bytes: enc("console.log(1)") },
  ];
  const b = bundleFiles(files);
  const out = unbundleFiles(b.bytes);
  assert.equal(out.length, 2);
  assert.equal(out[0].path, "assets/app.js");
  assert.equal(new TextDecoder().decode(out[0].bytes), "console.log(1)");
  assert.equal(out[1].path, "index.html");
  assert.equal(new TextDecoder().decode(out[1].bytes), "<h1>hi</h1>");
  assert.equal(out[0].encoding, 0);
});

test("a per-file encoding flag travels with the bundle (gzip flagged files)", () => {
  const b = bundleFiles([{ path: "blob", bytes: new Uint8Array([1, 2, 3]), encoding: 1 }]);
  const [f] = unbundleFiles(b.bytes);
  assert.equal(f.encoding, 1);
  assert.deepEqual([...f.bytes], [1, 2, 3]);
});

test("the piece splitter covers the bundle exactly once", () => {
  const bytes = new Uint8Array(PIECE_BYTES * 2 + 7).fill(9);
  const pieces = splitBundle(bytes);
  assert.equal(pieces.length, 3);
  assert.equal(pieces.reduce((n, p) => n + p.length, 0), bytes.length);
  for (const p of pieces) assert.ok(p.length <= PIECE_BYTES);
});

test("the on-chain budget is the piece count that fits cheaply (8 pieces)", () => {
  assert.equal(ONCHAIN_MAX_BYTES, PIECE_BYTES * 8);
});

test("the prawna publisher loads through the bare specifier or the monorepo subpath", async () => {
  const { prawnaPublisher } = await import("../src/index.js");
  const pub = await prawnaPublisher();
  assert.equal(typeof pub.encodeBlobs, "function");
  assert.equal(typeof pub.publishDistToIpfs, "function");
});

import test from "node:test";
import assert from "node:assert/strict";
import { artifactMessage, signArtifacts, verifyArtifacts, sha256, hex } from "../src/index.js";

const ARTIFACTS = [
  { path: "floret/floret-0.0.1-chromium.zip", sha256: "aa".repeat(32), bytes: 186507 },
  { path: "floret/floret-0.0.1-firefox.zip", sha256: "bb".repeat(32), bytes: 186556 },
];

test("artifact message is order-independent over the artifact list", () => {
  const a = artifactMessage(ARTIFACTS);
  const b = artifactMessage([...ARTIFACTS].reverse());
  assert.equal(hex(a), hex(b));
  assert.equal(a.length, 32);
});

test("build signs the artifact list once and the site verifies it", () => {
  const signed = signArtifacts(ARTIFACTS, new Uint8Array(32).fill(7));
  assert.equal(verifyArtifacts(ARTIFACTS, signed), true);
  // A changed artifact hash breaks the signature.
  const tampered = [{ ...ARTIFACTS[0], sha256: "cc".repeat(32) }, ARTIFACTS[1]];
  assert.equal(verifyArtifacts(tampered, signed), false);
  // A dropped artifact breaks it too.
  assert.equal(verifyArtifacts([ARTIFACTS[0]], signed), false);
  // The signature bytes are pinned to the artifact list only (same key, same list).
  assert.equal(verifyArtifacts(ARTIFACTS, signArtifacts(ARTIFACTS, new Uint8Array(32).fill(7))), true);
});

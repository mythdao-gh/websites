// Publish pipeline for mythdao websites.
//
// A project builds into `projects/<name>/dist/` (site + extension artifacts).
// Publishing does two things, in this order:
//   1. signs the artifact list with a WOTS+C one-time key (build-time only):
//      the signature + public key go INSIDE the site, the artifacts themselves
//      are fetched separately (and byte-exact, since IPFS never re-encodes);
//   2. adds the whole directory to IPFS in one recursive Kubo RPC call, so the
//      site and its artifacts share one CID and byte-identical files stay
//      byte-identical.

import { createHash } from "node:crypto";
import { keyPair, wotsVerify, schemeSeed, publicParam } from "@mythdao/websites-wots";

const utf8 = (s) => new TextEncoder().encode(s);

// ------------------------------------------------------------------ WOTS+C

const SIG_DOMAIN = "mythdao.websites.artifacts.v1";

/**
 * The 32-byte message a build signs: the domain tag and every artifact's
 * relative path + sha256, sorted by path, in a canonical text form.
 */
export function artifactMessage(artifacts) {
  const lines = [...artifacts]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((a) => `${a.path}\t${a.sha256}\t${a.bytes}`);
  const body = utf8(`${SIG_DOMAIN}\n${lines.join("\n")}\n`);
  return sha256(body);
}

/** Sign the artifact list once, at build time. Returns the embedded public key + signature. */
export function signArtifacts(artifacts, seed) {
  const msg = artifactMessage(artifacts);
  const kp = keyPair(seed, 0, 0);
  const sig = kp.sign(msg);
  return {
    message: hex(msg),
    publicParam: hex(kp.publicParam),
    leaf: hex(kp.leaf),
    randomizer: hex(sig.randomizer),
    chainValues: sig.values.map(hex),
    keySeedTag: "wots-c-leanxmss-keccak256",
  };
}

/** Verify an embedded signature against the artifact list (what the site does). */
export function verifyArtifacts(artifacts, signed) {
  const msg = artifactMessage(artifacts);
  if (hex(msg) !== signed.message) return false;
  const pp = unhex(signed.publicParam);
  const leaf = unhex(signed.leaf);
  const sig = {
    randomizer: unhex(signed.randomizer),
    values: signed.chainValues.map(unhex),
  };
  return wotsVerify(pp, 0, 0, msg, sig, leaf);
}

// -------------------------------------------------------------- IPFS (Kubo)

/**
 * Publish a whole built directory to IPFS, via prawna's `publishDistToIpfs`
 * (one recursive Kubo add, `cid-version=1`, byte-exact: IPFS never re-encodes
 * a file, so a signed zip stays bit-identical).
 *
 * `api` selects the Kubo HTTP RPC transport; omit it to use the `ipfs` CLI.
 */
export async function publishDirToIpfs(opts = {}) {
  const { publishDistToIpfs } = await import("@prawna/publisher");
  return publishDistToIpfs(opts);
}

// ------------------------------------------------------------------ helpers

export function sha256(bytes) {
  return new Uint8Array(createHash("sha256").update(bytes).digest());
}

export function hex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function unhex(h) {
  if (h.length % 2) throw new Error("odd hex length");
  return Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
}

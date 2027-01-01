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
  const { publishDistToIpfs } = await prawnaPublisher();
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

// ------------------------------------------------------------ prawna

let _publisher;
/**
 * Load `@prawna/publisher`. A git install of the prawna monorepo
 * (`github:mythdao-gh/prawna#<sha>`) resolves bare `@prawna/publisher` to the
 * repo ROOT (its package.json is `prawna`, workspaces), so the bare specifier
 * can fail to resolve to a package — fall back to the package path inside it.
 */
export async function prawnaPublisher() {
  if (_publisher) return _publisher;
  const tries = ["@prawna/publisher", "@prawna/publisher/packages/publisher/src/index.js"];
  const errors = [];
  for (const spec of tries) {
    try {
      _publisher = await import(spec);
      return _publisher;
    } catch (e) {
      errors.push(`${spec}: ${e?.code ?? e?.message}`);
    }
  }
  throw new Error(`cannot load @prawna/publisher (${errors.join("; ")})`);
}

// ------------------------------------------------- prawna on-chain publishing

// A site is published as one canonical **bundle** — a deterministic byte
// stream of the dist tree — committed on-chain through a PrawnaGateway:
//
//   prefer on-chain:  publishChunkAnchored(id, pieces) + setAnchor(root)
//   too large:        EIP-4844 blobs + setBlobAnchor(root)
//
// The bundle:
//   "MYTHSITE1" (9 bytes) ‖ u32be count ‖ for each file (sorted by path):
//     u32be pathLen ‖ path utf8 ‖ u8 encoding (0 raw, 1 gzip)
//     ‖ u32be dataLen ‖ data
//
// root = sha256(bundle bytes). The extension zips are NOT part of the bundle
// (they are the large artifacts; they go to IPFS and are covered by the WOTS+C
// one-time artifact signature instead).

export const PIECE_BYTES = 23552; // prawna MAX_PIECE_BYTES (24KB code limit − margin)
export const ONCHAIN_MAX_BYTES = PIECE_BYTES * 8; // above this, fall back to blobs

const MAGIC = new TextEncoder().encode("MYTHSITE1");

function u32be(n) {
  return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
}
function readU32(b, o) {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
}
function concat(parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

/**
 * Bundle a dist tree into the canonical site bytes.
 * @param {{path: string, bytes: Uint8Array, encoding?: number}[]} files
 */
export function bundleFiles(files) {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const parts = [MAGIC, u32be(sorted.length)];
  for (const f of sorted) {
    const pathBytes = utf8(f.path);
    parts.push(u32be(pathBytes.length), pathBytes, new Uint8Array([f.encoding ?? 0]), u32be(f.bytes.length), f.bytes);
  }
  const bytes = concat(parts);
  const root = sha256(bytes);
  return {
    bytes,
    root,
    rootHex: "0x" + hex(root),
    files: sorted.map((f) => ({ path: f.path, bytes: f.bytes.length, encoding: f.encoding ?? 0 })),
  };
}

/** Decode a site bundle back into its files. */
export function unbundleFiles(bytes) {
  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) throw new Error("bundle: bad magic");
  }
  let o = MAGIC.length;
  const count = readU32(bytes, o); o += 4;
  const files = [];
  for (let i = 0; i < count; i++) {
    const pathLen = readU32(bytes, o); o += 4;
    const path = new TextDecoder().decode(bytes.subarray(o, o + pathLen)); o += pathLen;
    const encoding = bytes[o]; o += 1;
    const dataLen = readU32(bytes, o); o += 4;
    files.push({ path, encoding, bytes: bytes.subarray(o, o + dataLen) }); o += dataLen;
  }
  return files;
}

/// Split a bundle into gateway pieces (prawna's MAX_PIECE_BYTES).
export function splitBundle(bytes) {
  const pieces = [];
  for (let i = 0; i < bytes.length; i += PIECE_BYTES) pieces.push(bytes.subarray(i, i + PIECE_BYTES));
  return pieces;
}

/// The gateway's site surface (anchored chunk + anchor + blob anchor).
export const SITE_GATEWAY_ABI = [
  "function publishChunkAnchored(bytes32 id, bytes[] data)",
  "function fetchAnchored(bytes32 id) view returns (bytes)",
  "function setAnchor(bytes32 root)",
  "function anchor() view returns (bytes32)",
  "function setBlobAnchor(bytes32 root)",
  "function extendBlobAnchor(bytes32 root)",
  "function blobAnchor() view returns (bytes32)",
  "function blobCount() view returns (uint256)",
];

/// keccak256("mythdao.site.<project>") — the anchored-chunk id for a project.
export async function siteId(project) {
  const { keccak256, toUtf8Bytes } = await import("ethers");
  return keccak256(toUtf8Bytes(`mythdao.site.${project}`));
}

/**
 * Publish a site bundle on-chain through a PrawnaGateway.
 * Prefers pieces (cheap to read, one tx per bundle); falls back to EIP-4844
 * blobs when the bundle exceeds `maxOnchainBytes`.
 *
 * @param {object} args
 * @param {ReturnType<typeof bundleFiles>} args.bundle
 * @param {string} args.project
 * @param {string} args.gatewayAddress
 * @param {any} args.signer  ethers Signer (write)
 * @param {number} [args.maxOnchainBytes]
 * @param {{blobToKZGCommitment: Function, computeBlobKZGProof: Function}} [args.kzg]
 *   for the blob fallback (see kzgFromWasm)
 */
export async function publishBundleOnchain({ bundle, project, gatewayAddress, signer, maxOnchainBytes = ONCHAIN_MAX_BYTES, kzg }) {
  const { ethers } = await import("ethers");
  const id = await siteId(project);
  const gateway = new ethers.Contract(gatewayAddress, SITE_GATEWAY_ABI, signer);
  const root = bundle.rootHex;
  const size = bundle.bytes.length;

  if (size <= maxOnchainBytes) {
    const pieces = splitBundle(bundle.bytes).map((p) => ethers.hexlify(p));
    const tx = await gateway.publishChunkAnchored(id, pieces);
    const receipt = await tx.wait();
    const anchorTx = await gateway.setAnchor(root);
    const anchorReceipt = await anchorTx.wait();
    return {
      mode: "pieces",
      id,
      root,
      bytes: size,
      pieces: pieces.length,
      gas: (receipt.gasUsed + anchorReceipt.gasUsed).toString(),
      anchorTx: anchorTx.hash,
    };
  }

  // too large for contract code: EIP-4844 blob payload
  if (!kzg) throw new Error("blob fallback requires a kzg implementation");
  const { encodeBlobs } = await prawnaPublisher();
  const blobs = encodeBlobs(bundle.bytes).map((b) => ethers.hexlify(b));
  const data = gateway.interface.encodeFunctionData("setBlobAnchor", [root]);
  const tx = await signer.sendTransaction({
    to: gatewayAddress,
    data,
    blobs,
    kzg,
  });
  const receipt = await tx.wait();
  return { mode: "blobs", id, root, bytes: size, blobs: blobs.length, gas: receipt.gasUsed.toString(), anchorTx: tx.hash };
}

/**
 * Wrap kzg-wasm as an ethers blob kzg ({blobToKZGCommitment, computeBlobKZGProof}).
 */
export async function kzgFromWasm() {
  const { loadKZG } = await import("kzg-wasm");
  const k = await loadKZG();
  // ethers picks `computeBlobKZGProof` (hex string → hex string) when the
  // aliases `computeBlobProof`/`computeBlobKzgProof` (which expect byte arrays)
  // are absent.
  return {
    blobToKZGCommitment: (hex) => k.blobToKZGCommitment(hex),
    computeBlobKZGProof: (hexBlob, hexCommitment) => k.computeBlobKZGProof(hexBlob, hexCommitment),
  };
}

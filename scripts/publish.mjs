// Publish one project: sign the artifact list, write artifacts.json into the
// built site, then upload the whole dist dir to IPFS.
//
//   node scripts/publish.mjs <project> [--api http://127.0.0.1:5001/api/v0]
//                                       [--gateway https://ipfs.io/ipfs]
//                                       [--seed <hex seed for a fixed key>]
//
// With no --seed a fresh one-time key is generated from random bytes, which is
// the intended use: a WOTS+C key signs once, at build time, and is not reused.
// The seed is not stored; only the public key and the signature are embedded.

import { createHash, randomBytes } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256, hex, signArtifacts, publishDirToIpfs } from "../packages/publish/src/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

const args = process.argv.slice(2);
const project = args.find((a) => !a.startsWith("--"));
if (!project) {
  console.error("usage: publish.mjs <project> [--api URL] [--gateway URL] [--seed hex]");
  process.exit(1);
}
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const projectDir = path.join(root, "projects", project);
const dist = path.join(projectDir, "dist");
const meta = JSON.parse(await readFile(path.join(projectDir, "project.json"), "utf8"));

const api = flag("api", process.env.IPFS_API ?? "http://127.0.0.1:5001/api/v0");
const gateway = flag("gateway", process.env.IPFS_GATEWAY ?? "https://ipfs.io/ipfs");
const seedHex = flag("seed", null);
const seed = seedHex ? Uint8Array.from(seedHex.match(/../g).map((x) => parseInt(x, 16))) : randomBytes(32);

// 1. Hash every artifact the site offers for download.
const artifacts = [];
for (const spec of meta.artifacts ?? []) {
  const abs = path.join(dist, spec.dest);
  const bytes = await readFile(abs);
  artifacts.push({
    path: spec.dest,
    build: spec.build,
    browser: spec.browser,
    bytes: bytes.length,
    sha256: hex(sha256(bytes)),
  });
}

// 2. Sign the list once (WOTS+C), then write the signed list into the site.
const signature = signArtifacts(artifacts, seed);
if (artifacts.length > 0) {
  await writeFile(
    path.join(dist, "artifacts.json"),
    JSON.stringify({ artifacts, signature }, null, 2) + "\n",
  );
}

// 3. Upload the whole dist dir (byte-exact) and print the result.
//
// prawna's helper adds with `wrap-with-directory=true`, so the returned CID is
// a wrapper whose only child is the directory named after `dir` (here `dist`).
// Resolve that single child to get the CID the site is actually served from.
const result = await publishDirToIpfs({ dir: dist, api, gateway });
let siteCid = result.cid;
try {
  const res = await fetch(`${api}/ls?arg=${result.cid}`, { method: "POST" });
  if (res.ok) {
    const body = await res.json();
    const links = body?.Objects?.[0]?.Links ?? [];
    if (links.length === 1 && links[0].Name === path.basename(dist)) siteCid = links[0].Hash;
  }
} catch {
  // keep the wrapper CID; it is still a valid tree
}
console.log(
  JSON.stringify(
    { project, artifacts: artifacts.length, cid: siteCid, uploadCid: result.cid, url: `${gateway}/${siteCid}/`, files: result.files },
    null,
    2,
  ),
);

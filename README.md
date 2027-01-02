# mythdao websites

Every mythdao project's public website, in one repo, one subpath per project.
Projects:
- **floret** — wallet, extension downloads, extension connector.
- **contracts** — mini frontends: one page per contract, generated from each
  repo's Forge ABIs (`scripts/gen-contracts.mjs`, see `projects/contracts/README.md`).

```
projects/<project>/
  project.json        name, subpath, and the artifacts to sign
  site/               Vite project (index.html, download.html, src/, public/)
  artifacts/          files copied into dist/ byte-exact (extension zips)
  dist/               build output (gitignored) — the thing that is published
packages/wots-c/      WOTS+C one-time signatures (Keccak-256, leanXMSS params)
packages/publish/     sign the artifact list + upload a dist dir to IPFS (via prawna)
scripts/build.mjs     build one project (Vite + artifacts)
scripts/publish.mjs   sign + publish one project to IPFS
```

## Build and publish

```sh
node scripts/build.mjs floret          # Vite build + copy artifacts into dist/
node scripts/publish.mjs floret        # sign artifacts, add dist/ to IPFS, print the CID
node scripts/build.mjs contracts       # generate the contract pages, then Vite build
```

`publish.mjs` talks to a Kubo RPC node (`--api`, default `http://127.0.0.1:5001/api/v0`);
omit `--api` to use the `ipfs` CLI instead. The IPFS upload is prawna's
`publishDistToIpfs` (one recursive add, `cid-version=1`, byte-exact). It prints
the site-root CID — the CID of the directory containing `index.html`, which is
what you serve (`<gateway>/<cid>/`) or pin in a name.

The site is rooted at a subpath: on a shared gateway set `base`/links so
`/floret/` serves `projects/floret/dist/`. Under IPFS the whole tree lives at
one CID and `floret/` is wherever you mount it.

## Signed artifacts

At publish, every artifact (extension zips) is hashed into a canonical list
(path, size, sha256), the list is signed once with a **WOTS+C** one-time key
(Keccak-256, leanXMSS parameters — `packages/wots-c`), and the signature plus
the public key are written into the site as `artifacts.json`. The files are
fetched separately and verified in the browser against their hashes in the
signed list; IPFS never re-encodes a file, so a signed zip stays byte-identical.

A WOTS+C key signs **once** and is not stored: `publish.mjs` generates a fresh
seed per build (pass `--seed <hex>` only to reproduce a specific build). The
public key lives in the site; the private seed lives only for that build.

## Why prawna is only used for publishing

`@prawna/plugin-vite`'s loader-transform is single-entry: multi-page sites
collide on `prawna-manifest.json`/`loader-runtime.js`, and a service worker
cannot be a loader bootstrap chunk (it must be a plain script at a fixed URL).
So the floret site is a normal Vite multi-page build (its SW ships via
`public/`), and prawna owns the IPFS upload (`publishDistToIpfs`) — a split
both repos agree on. A future single-page, compression-heavy project can put
its app payload through the prawna plugin and the same publish path.

## Layout per project

- `site/index.html` — the landing page (wallet host via `floret-sw.js`, connector blurb)
- `site/download.html` — signed artifact list + per-build downloads
- `site/public/floret-sw.js`, `floret-client.js` — the wallet service worker and page client (from floret)
- `site/src/*` — page scripts + styles
- `artifacts/floret/*.zip` — the extension builds copied out of floret (`npm run build:extension`)

A project with a `generate` field in `project.json` runs that script before the
Vite build (`contracts` does: `scripts/gen-contracts.mjs` writes the pages and
the canonical registry snapshot).

## Adding a project

Copy `projects/floret/` to `projects/<name>/`, change `project.json` (`name`,
`subpath`, `artifacts`), and point its `site/vite.config.js` `outDir` at
`../dist`. The Vite `base` stays `./` so the same build works at any subpath or
CID. `scripts/build.mjs <name>` and `scripts/publish.mjs <name>` then work
unchanged; the new project gets its own signed artifact list and its own CID
under the shared repo (or mount it under `<subpath>/` on the gateway).

## prawna (on-chain) publishing

`publish.mjs <project> --onchain --gateway-address <addr> --rpc <url> --key <hex>`
also commits the **site** to a PrawnaGateway (`@prawna/publisher`, git-pinned):

- The site is bundled deterministically: `"MYTHSITE1" ‖ u32 count ‖` for each file
  (sorted by path) `u32 pathLen ‖ path ‖ u8 encoding (0 raw, 1 gzip) ‖ u32 len ‖ bytes`.
  **root = sha256(bundle)**. Root is over the stored bytes; the encoding flag lets
  a gzip resource and a raw bundle cross-check.
- **Prefer on-chain**: `publishChunkAnchored(id, pieces)` (pieces ≤ 23552 bytes,
  prawna's `MAX_PIECE_BYTES`) + `setAnchor(root)`, id = `keccak256("mythdao.site.<project>")`.
- **Fall back to blobs** when the bundle exceeds 8 pieces (`ONCHAIN_MAX_BYTES`,
  188 416 bytes): an EIP-4844 blob transaction calling `setBlobAnchor(root)` with
  the bundle in blobs (kzg-wasm).
- The **extension zips are split out** of the on-chain bundle — they stay in the
  IPFS publish and are covered by the WOTS+C one-time artifact signature.
- `anchor.json` (`mode`, `root`, `id`, `pieces`/`blobs`, `anchorTx`) is written
  into `dist/` before the IPFS upload.

**Whoever owns the gateway owns the anchor.** The publish path takes any
`--gateway-address` and a `--key` that passes the gateway's `onlyConfig`; it
does not assume prawna's governance is the authority. A consumer that wants to
own its anchors deploys its own `PrawnaGateway` behind its own `MultiBeacon` +
`GovernedProxy` (IDs are per-beacon), then `setAuthority(<their authority>)` —
e.g. gkgoat-worker's `TreesStructure`/`TreesAuthority` (Merkle policy tree,
role `gkgoat.policy.siteAdmin`). Chunk ids are keyed by `keccak256("mythdao.site.<project>")`
by convention only; any bytes32 the gateway owner picks works, and pieces are
CREATE2-deployed by that gateway so a second gateway has its own piece addresses.

Helpers: `packages/publish/src/index.js` — `bundleFiles`, `unbundleFiles`,
`splitBundle`, `siteId`, `publishBundleOnchain`, `kzgFromWasm`, `PIECE_BYTES`,
`ONCHAIN_MAX_BYTES`.

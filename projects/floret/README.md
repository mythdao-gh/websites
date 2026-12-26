# floret site

Published at the `floret/` subpath.

- `index.html` — wallet (mounts floret's UI through the site's own service worker)
  and the extension-connector explanation.
- `download.html` — the signed artifact list: every extension zip, its size and
  SHA-256, and the WOTS+C signature check done in the browser.
- `site/public/floret-sw.js` — the wallet host (service worker); register it at
  `/floret/floret-sw.js` with scope `/floret/` (the floret client's defaults).
- `site/public/floret-client.js` — the page client (EIP-6963 shim, wallet mount).
- `artifacts/floret/*.zip` — four extension builds: `standalone`/`linked` ×
  `chromium`/`firefox`, copied from floret's `extension/out/` after
  `npm run build:extension`.

Rebuild the artifacts from floret first (the manifests carry `homepage_url`
pointing at this site):

```sh
(cd ../floret && npm run build:extension)
cp ../floret/extension/out/{standalone,linked}/*.zip artifacts/floret/
cp ../floret/extension/out/website/floret-{sw,client}.js site/public/
```

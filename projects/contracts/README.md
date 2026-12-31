# contracts — mini frontends for every contract

One page per contract, generated from each repo's Forge build output
(`out/<File>.sol/<Name>.json`): every readable function gets a **read** button
that shows the decoded result, every mutating function gets inputs and a **send**
button through the connected wallet, and the ABI's events and errors are listed.

```
projects/contracts/
  project.json          name + subpath + the generator hook
  site/
    src/mini.js         the shared runtime (renderContractPage / renderIndex)
    style.css
    vite.config.js      multi-page: one entry per generated page
    pages/              GENERATED (by scripts/gen-contracts.mjs)
      index.html        the landing list
      <repo>/<Name>.html, <Name>.json
    canonical.json      GENERATED from ../deploy/canonical.json
    pages/index.json    GENERATED index of descriptors
```

## Regenerate

```sh
node scripts/gen-contracts.mjs            # reads ../eth/<repo>/out
node scripts/build.mjs contracts          # runs the generator, then vite build
```

`gen-contracts.mjs` reads every contract-bearing repo's Forge output
(`../eth/<repo>/out/<File>.sol/<Name>.json`, plus `../prawna/contracts/out` and
`../deploy/contracts/out`): `account attest auth autolift batchcalls escrow
fakeable flow governance guard markets messaging refuje sc sphinc-wallet wots`
plus prawna and deploy — 81 pages at the time of writing. It finds a repo's
`src` and `out` from its `foundry.toml` when they are not at the top (batchcalls
has `solidity/`, messaging has `contracts/`), keeps only contracts
declared under `<repo>/src/**` (not libs, not mocks, not interfaces with no
bytecode), and writes one page + descriptor per contract. It also copies the
canonical deployment registry from `../deploy/canonical.json` so a contract page
that matches a registry entry offers a "use the canonical address" button (the
Ziren adapter falls back to the canonical terminal).

## The swap page

`swap.html` (built from `site/swap.html` + `site/src/swap.js`) is the dedicated
wrapper-aware swap frontend for `eth/swap`:

- set the **router** (`SwapRouter`) and the chain (the eight chains, v2/v3/v4
  Uniswap venue defaults per chain);
- register the deployed wrapper **adapters** (one row each: kind + address, and
  the named inner for a `ShareWrapperAdapter` basket);
- give `tokenIn` / `tokenOut` and an amount: **build path** walks each token's
  `wrapper → inner` chain through the configured adapters (`claims` / `innerOf`
  view calls) and shows the `Step[]` it would run — one UNWRAP per layer, one
  VENUE hop between the anchors (skipped when the anchors match), one WRAP per
  layer, plus the chosen venue's data (v3 fee, v4 `PoolKey` + tickSpacing +
  hooks);
- **quote** calls `quotePath` (the executor's rounding; v3/v4 return 0 — no
  on-chain view quote, so `minOut` is yours);
- **approve** + **send swapPath** go through the connected wallet (native input
  uses `msg.value`).

## The page

- **address + chain** pickers; the address is remembered per contract in
  `localStorage`. A bytecode check shows `N bytes of code` and the code hash, or
  "no code at this address on this chain" (a pending, counterfactual address
  reads that way until its broadcast lands).
- **read** (view/pure): calls through the selected chain's RPC
  (`CHAINS` in `mini.js`) — no wallet needed.
- **write** (nonpayable/payable): needs "connect wallet" (EIP-1193), then sends
  through the wallet's signer and waits for the receipt.
- inputs are coerced per Solidity type (`address`, `bool`, `uint*`, `bytes*`,
  `string`, `T[]` comma-separated, `tuple` JSON); outputs are printed as the
  decoded return value (a failed call prints the revert reason).
- events and errors of the ABI are listed below the functions.

Everything is static (one HTML per contract + one JSON blob each), so the site
works at a subpath or under an IPFS CID unchanged.

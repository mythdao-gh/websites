// swap.js — the dedicated wrapper-aware swap page.
//
// A route builder on top of the `eth/swap` router (SwapRouter / InnerSwapRouter):
//   tokenIn → [UNWRAP layers] → [VENUE hop] → [WRAP layers] → tokenOut
// Each layer is its own Step (the plan's "one step per wrapper layer"). The page
// reads `WrapperAdapterKind` (the adapter contracts deployed from eth/swap), the
// per-chain Uniswap v2/v3/v4 venue addresses, and the wrapper graph via
// `underlying()` / `asset()` probes. It does NOT guess: every adapter, wrapper
// and venue is named by the caller (the router never reads a registry).
//
// Everything is static: the page is plain HTML + one JS module, so the built site
// works at any subpath or IPFS CID.

import {
  BrowserProvider, Contract, Interface, JsonRpcProvider, getAddress, isAddress, keccak256,
} from "ethers";

export const CHAINS = {
  1: { name: "Ethereum", rpc: "https://ethereum-rpc.publicnode.com" },
  10: { name: "Optimism", rpc: "https://mainnet.optimism.io" },
  8453: { name: "Base", rpc: "https://mainnet.base.org" },
  42161: { name: "Arbitrum", rpc: "https://arb1.arbitrum.io/rpc" },
  11155111: { name: "Sepolia", rpc: "https://ethereum-sepolia-rpc.publicnode.com" },
  84532: { name: "Base Sepolia", rpc: "https://sepolia.base.org" },
  421614: { name: "Arbitrum Sepolia", rpc: "https://sepolia-rollup.arbitrum.io/rpc" },
  31337: { name: "Local (anvil)", rpc: "http://127.0.0.1:8545" },
};

/** Per-chain Uniswap addresses (v2 router, v3 SwapRouter, v4 PoolManager). */
export const UNISWAP = {
  1: {
    v2: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    v3: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    v4: "0x000000000004444c5dc75cB358380D2e3dE08A90",
  },
  10: {
    v2: "0x4A7b5Da61326A6379179b40d00F57E5bbDC962c2",
    v3: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    v4: "0x9a13f98Cb987694C9F086b1F5eB990EeA8264Ec3",
  },
  8453: {
    v2: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
    v3: "0x2626664c2603336E57B271c5C0b26F421741e481",
    v4: "0x498581fF718922c3f8e6A244956aF099B2652b2b",
  },
  42161: {
    v2: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
    v3: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    v4: "0x360E68faCcca8cA495c1B759Fd9EEe466db9FB32",
  },
  11155111: {
    v2: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    v3: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    v4: "0xE03A1074c86CFeDd5C142C4F04F1a1536e203543",
  },
  84532: {
    v2: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
    v3: "0x2626664c2603336E57B271c5C0b26F421741e481",
    v4: "0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408",
  },
  421614: {
    v2: "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24",
    v3: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    v4: "0x360E68faCcca8cA495c1B759Fd9EEe466db9FB32",
  },
};

export const STEP_KIND = { UNWRAP: 0, WRAP: 1, VENUE: 2, INNER_SWAP: 3 };

/** The ABI fragments the page needs (kept local so the page has no build step). */
export const ROUTER_ABI = [
  {
    name: "swapPath",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "amountIn", type: "uint256" },
      {
        name: "steps",
        type: "tuple[]",
        components: [
          { name: "kind", type: "uint8" },
          { name: "target", type: "address" },
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "minOut", type: "uint256" },
          { name: "data", type: "bytes" },
        ],
      },
      { name: "minOut", type: "uint256" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amountOut", type: "uint256" }],
  },
  {
    name: "quotePath",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        name: "steps",
        type: "tuple[]",
        components: [
          { name: "kind", type: "uint8" },
          { name: "target", type: "address" },
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "minOut", type: "uint256" },
          { name: "data", type: "bytes" },
        ],
      },
      { name: "amountIn", type: "uint256" },
    ],
    outputs: [{ name: "amountOut", type: "uint256" }],
  },
  {
    name: "anchorOf",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "token", type: "address" },
      { name: "adapters", type: "address[]" },
    ],
    outputs: [{ name: "chain", type: "address[]" }],
  },
];

/** ERC20 + wrapper probe ABIs (the page inspects a token, it does not need its full ABI). */
export const ERC20_ABI = [
  { name: "name", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { name: "symbol", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { name: "decimals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "allowance", type: "function", stateMutability: "view", inputs: [{ type: "address" }, { type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }] },
  { name: "underlying", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "asset", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
];

export const WRAPPER_ADAPTER_ABI = [
  { name: "claims", type: "function", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "bool" }] },
  { name: "innerOf", type: "function", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "address" }] },
  { name: "previewUnwrap", type: "function", stateMutability: "view", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "previewWrap", type: "function", stateMutability: "view", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "uint256" }] },
];

/** The kinds of wrapper adapter deployed from eth/swap. `style` picks the shape. */
export const ADAPTER_KINDS = [
  { id: "erc20-0", label: "Erc20WrapperAdapter (FakeableERC20: wrap/unwrap)", build: () => new Interface([]) },
  { id: "erc20-1", label: "Erc20WrapperAdapter (OZ ERC20Wrapper: depositFor/withdrawTo)" },
  { id: "weth", label: "WethAdapter (WETH ↔ native ETH)" },
  { id: "erc4626", label: "Erc4626Adapter (vault shares ↔ asset)" },
  { id: "share-0", label: "ShareWrapperAdapter (sc.Token, named inner)" },
  { id: "share-1", label: "ShareWrapperAdapter (ModularTokenCore, named inner)" },
];

// ── tiny DOM helpers ─────────────────────────────────────────────────────────

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null) continue;
    n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

const short = (s) => (typeof s === "string" && s.length > 20 ? `${s.slice(0, 10)}…${s.slice(-8)}` : String(s));

// ── the page ─────────────────────────────────────────────────────────────────

export async function renderSwapPage(root) {
  // ── config / state
  let chainId = Number(localStorage.getItem("swap.chain") || 1);
  let provider = null;
  let signer = null;
  let routerAddr = localStorage.getItem("swap.router") || "";
  let wethAddr = localStorage.getItem("swap.weth") || "";
  let adapters = JSON.parse(localStorage.getItem("swap.adapters") || "[]");
  // adapters: [{ kind, address, inner }] (one per deployed adapter contract)
  let venues = JSON.parse(localStorage.getItem("swap.venues") || "{}");
  // venues: { v2, v3, v4 } addresses (default from UNISWAP[chainId])

  const out = el("pre", { class: "out", id: "swap-out" });
  const log = (...a) => { out.textContent = a.map((x) => (typeof x === "object" ? JSON.stringify(x, (_, y) => (typeof y === "bigint" ? y.toString() : y)) : String(x))).join(" ") + "\n" + out.textContent; };
  const status = el("span", { class: "status" });

  const chainSel = el("select", { id: "swap-chain" }, ...Object.entries(CHAINS).map(([id, c]) =>
    el("option", { value: id, ...(Number(id) === chainId ? { selected: "selected" } : {}) }, `${c.name} (${id})`)));

  async function refreshProvider() {
    if (signer) { provider = signer.provider; return; }
    provider = new JsonRpcProvider(CHAINS[chainId].rpc, chainId, { staticNetwork: true });
  }

  // ── controls: chain + router + adapters + venues
  const routerInput = el("input", { id: "swap-router", type: "text", placeholder: "SwapRouter address", value: routerAddr, size: 46 });
  const wethInput = el("input", { id: "swap-weth", type: "text", placeholder: "WETH address (native anchor)", value: wethAddr, size: 46 });

  const adapterRows = el("div", { class: "adapter-rows" });
  function renderAdapters() {
    adapterRows.replaceChildren(...adapters.map((a, i) => {
      const kindSel = el("select", {}, ...ADAPTER_KINDS.map((k) =>
        el("option", { value: k.id, ...(k.id === a.kind ? { selected: "selected" } : {}) }, k.label)));
      const addr = el("input", { type: "text", "data-role": "adapter-address", placeholder: "adapter address", value: a.address || "", size: 46 });
      const inner = el("input", { type: "text", placeholder: "named inner (basket only)", value: a.inner || "", size: 46 });
      kindSel.addEventListener("change", () => { a.kind = kindSel.value; saveAdapters(); });
      addr.addEventListener("change", () => { a.address = addr.value.trim(); saveAdapters(); });
      inner.addEventListener("change", () => { a.inner = inner.value.trim(); saveAdapters(); });
      return el("div", { class: "row" }, el("label", {}, el("span", {}, `adapter ${i + 1}`), kindSel),
        addr, inner,
        el("button", { type: "button", onclick: () => { adapters.splice(i, 1); saveAdapters(); renderAdapters(); } }, "remove"));
    }));
    adapterRows.append(el("button", { type: "button", onclick: () => { adapters.push({ kind: ADAPTER_KINDS[0].id, address: "", inner: "" }); saveAdapters(); renderAdapters(); } }, "add adapter"));
  }
  function saveAdapters() { localStorage.setItem("swap.adapters", JSON.stringify(adapters)); }

  const venueInputs = {};
  function venueRow(key, label) {
    const v = venues[key] ?? UNISWAP[chainId]?.[key] ?? "";
    const inp = el("input", { type: "text", "data-role": `venue-${key}`, placeholder: label, value: v, size: 46 });
    inp.addEventListener("change", () => { venues[key] = inp.value.trim(); localStorage.setItem("swap.venues", JSON.stringify(venues)); });
    venueInputs[key] = inp;
    return el("div", { class: "row" }, el("label", {}, el("span", {}, label), inp));
  }

  // ── route builder state
  const tokenInInput = el("input", { id: "swap-token-in", type: "text", placeholder: "tokenIn (address or 0x0 for native ETH)", size: 46 });
  const tokenOutInput = el("input", { id: "swap-token-out", type: "text", placeholder: "tokenOut (address or 0x0 for native ETH)", size: 46 });
  const amountInput = el("input", { id: "swap-amount-in", type: "text", placeholder: "amountIn (raw units)", value: "" });
  const minOutInput = el("input", { id: "swap-min-out", type: "text", placeholder: "route minOut (raw units)", value: "0" });
  const deadlineInput = el("input", { id: "swap-deadline", type: "text", placeholder: "deadline (unix seconds, 0 = none)", value: "0" });
  const venueSel = el("select", { id: "swap-venue" }, el("option", { value: "v2" }, "Uniswap v2"), el("option", { value: "v3" }, "Uniswap v3"), el("option", { value: "v4" }, "Uniswap v4"));
  const feeInput = el("input", { id: "swap-fee", type: "text", placeholder: "fee tier (v3/v4, e.g. 3000)", value: "3000" });
  const tickInput = el("input", { id: "swap-tick", type: "text", placeholder: "tickSpacing (v4, e.g. 60)", value: "60" });
  const hookInput = el("input", { id: "swap-hooks", type: "text", placeholder: "hooks (v4, 0x0 = none)", value: "0x0000000000000000000000000000000000000000" });
  const limitInput = el("input", { id: "swap-limit", type: "text", placeholder: "sqrtPriceLimitX96 (v4, 0 = default)", value: "0" });

  // ── token inspection: walk the wrapper graph (view reads only)
  async function probeToken(addr) {
    if (!isAddress(addr)) throw new Error("bad address");
    const c = new Contract(addr, ERC20_ABI, provider);
    const [symbol, decimals] = await Promise.all([
      c.symbol().catch(() => "?"),
      c.decimals().catch(() => 18),
    ]);
    return { address: getAddress(addr), symbol, decimals };
  }

  /** Walk a token's wrapper → inner chain through the configured adapters.
   *  Returns the chain [{ token, adapter, inner }] plus the base token. */
  async function walkWrappers(token) {
    const chain = [];
    let cur = getAddress(token);
    const seen = new Set();
    while (true) {
      if (seen.has(cur)) throw new Error(`wrapper cycle at ${cur}`);
      seen.add(cur);
      const tried = [];
      let found = null;
      for (const a of adapters) {
        if (!isAddress(a.address)) continue;
        try {
          const ad = new Contract(a.address, WRAPPER_ADAPTER_ABI, provider);
          if (!(await ad.claims(cur))) continue;
          const inner = await ad.innerOf(cur);
          found = { token: cur, adapter: a.address, kind: a.kind, inner: getAddress(inner) };
          tried.push(a);
          break;
        } catch { /* not claimed */ }
      }
      if (!found) break;
      chain.push(found);
      cur = found.inner;
    }
    return { chain, base: cur };
  }

  /** Build the Step[] for tokenIn → tokenOut:
   *  unwrap layers (one step per layer), the venue hop (unless the anchors are
   *  the same token), wrap layers (one step per layer). */
  function buildSteps(tokenIn, tokenOut, inChain, outChain, baseIn, baseOut) {
    const steps = [];
    // UNWRAP layers: tokenIn down to baseIn
    for (const link of inChain) {
      steps.push({
        kind: STEP_KIND.UNWRAP,
        target: link.adapter,
        tokenIn: link.token,
        tokenOut: link.inner,
        minOut: 0n,
        data: "0x",
      });
    }
    // VENUE hop between the two anchors (skip when the anchors are the same)
    if (baseIn.toLowerCase() !== baseOut.toLowerCase()) {
      steps.push({
        kind: STEP_KIND.VENUE,
        target: venueAddr(),
        tokenIn: baseIn,
        tokenOut: baseOut,
        minOut: 0n,
        data: venueData(baseIn, baseOut),
      });
    }
    // WRAP layers: baseOut up to tokenOut (outChain is [tokenOut, …, baseOut])
    for (const link of [...outChain].reverse()) {
      steps.push({
        kind: STEP_KIND.WRAP,
        target: link.adapter,
        tokenIn: link.inner,
        tokenOut: link.token,
        minOut: 0n,
        data: "0x",
      });
    }
    return steps;
  }

  function venueAddr() {
    const key = venueSel.value;
    return (venues[key] ?? UNISWAP[chainId]?.[key] ?? "").trim();
  }

  function venueData(baseIn, baseOut) {
    const key = venueSel.value;
    const abi = new Interface([
      key === "v3"
        ? "function f(uint24 fee, address[] path)"
        : key === "v4"
          ? "function f((address currency0,address currency1,uint24 fee,int24 tickSpacing,address hooks) key, bytes hookData, uint160 limit)"
          : "function f(address[] path)",
    ]);
    try {
      if (key === "v3") {
        return abi.encodeFunctionData("f", [Number(feeInput.value), [baseIn, baseOut]]);
      }
      if (key === "v4") {
        // PoolKey currencies must be sorted numerically (native address(0) first)
        const c0 = BigInt(baseIn) <= BigInt(baseOut) ? baseIn : baseOut;
        const c1 = BigInt(baseIn) <= BigInt(baseOut) ? baseOut : baseIn;
        return abi.encodeFunctionData("f", [{
          currency0: c0, currency1: c1, fee: Number(feeInput.value),
          tickSpacing: Number(tickInput.value), hooks: hookInput.value.trim(),
        }, "0x", BigInt(limitInput.value || "0")]);
      }
      return "0x"; // v2: the adapter builds [tokenIn, tokenOut]
    } catch { return "0x"; }
  }

  async function buildAndLog() {
    if (!isAddress(routerAddr)) throw new Error("set the router address first");
    await refreshProvider();
    const tokenIn = tokenInInput.value.trim() === "" ? "0x0000000000000000000000000000000000000000" : tokenInInput.value.trim();
    const tokenOut = tokenOutInput.value.trim() === "" ? "0x0000000000000000000000000000000000000000" : tokenOutInput.value.trim();
    if (!isAddress(tokenIn) || !isAddress(tokenOut)) throw new Error("tokenIn/tokenOut must be addresses");
    const inWalk = tokenIn === "0x0000000000000000000000000000000000000000"
      ? { chain: [], base: tokenIn } : await walkWrappers(tokenIn);
    const outWalk = tokenOut === "0x0000000000000000000000000000000000000000"
      ? { chain: [], base: tokenOut } : await walkWrappers(tokenOut);
    const steps = buildSteps(tokenIn, tokenOut, inWalk.chain, outWalk.chain, inWalk.base, outWalk.base);
    return { tokenIn, tokenOut, steps, inWalk, outWalk };
  }

  // ── actions
  async function doQuote() {
    try {
      const { steps } = await buildAndLog();
      const router = new Contract(routerAddr, ROUTER_ABI, provider);
      const amountIn = BigInt(amountInput.value.trim() || "0");
      const quoted = await router.quotePath(steps, amountIn);
      log(`quotePath(${amountIn}) → ${quoted}`);
      log("steps:", steps.map((s) => `${["UNWRAP", "WRAP", "VENUE", "INNER"][s.kind]}:${short(s.tokenIn)}→${short(s.tokenOut)} @${short(s.target)}`));
    } catch (e) { log("quote failed: " + (e.shortMessage ?? e.reason ?? e.message)); }
  }

  async function doPreview() {
    try {
      const { tokenIn, tokenOut, steps } = await buildAndLog();
      log(`tokenIn ${tokenIn} → base ${await probeTokenOrNative(steps[0]?.tokenIn ?? tokenIn)}`);
      const inBase = steps.length ? steps.find((s) => s.kind === STEP_KIND.UNWRAP)?.tokenOut : tokenIn;
      const outBase = steps.length ? [...steps].reverse().find((s) => s.kind === STEP_KIND.WRAP)?.tokenIn : tokenOut;
      log(`anchors: ${inBase ?? tokenIn} → ${outBase ?? tokenOut}`);
      log("steps:", steps.length);
      for (const s of steps) {
        log(`  ${["UNWRAP", "WRAP", "VENUE", "INNER"][s.kind]} ${short(s.tokenIn)} → ${short(s.tokenOut)} via ${short(s.target)}`);
      }
    } catch (e) { log("preview failed: " + (e.shortMessage ?? e.reason ?? e.message)); }
  }

  async function probeTokenOrNative(a) {
    if (a === "0x0000000000000000000000000000000000000000") return "native ETH";
    try { return (await probeToken(a)).symbol; } catch { return a; }
  }

  async function doApprove() {
    try {
      if (!signer) throw new Error("connect a wallet first");
      const { tokenIn } = await buildAndLog();
      const amountIn = BigInt(amountInput.value.trim() || "0");
      if (tokenIn === "0x0000000000000000000000000000000000000000") { log("native input: no approval needed"); return; }
      const tok = new Contract(tokenIn, ERC20_ABI, signer);
      const tx = await tok.approve(routerAddr, amountIn);
      log(`approve(${short(routerAddr)}, ${amountIn}) → tx ${tx.hash}`);
      const rc = await tx.wait();
      log(`approved in block ${rc.blockNumber}`);
    } catch (e) { log("approve failed: " + (e.shortMessage ?? e.reason ?? e.message)); }
  }

  async function doSend() {
    try {
      if (!signer) throw new Error("connect a wallet first");
      const { tokenIn, steps } = await buildAndLog();
      const amountIn = BigInt(amountInput.value.trim() || "0");
      const minOut = BigInt(minOutInput.value.trim() || "0");
      const deadline = BigInt(deadlineInput.value.trim() || "0");
      const router = new Contract(routerAddr, ROUTER_ABI, signer);
      const recipient = await signer.getAddress();
      const native = tokenIn === "0x0000000000000000000000000000000000000000";
      const tx = native
        ? await router.swapPath(recipient, amountIn, steps, minOut, deadline, { value: amountIn })
        : await router.swapPath(recipient, amountIn, steps, minOut, deadline);
      log(`swapPath → tx ${tx.hash}`);
      const rc = await tx.wait();
      log(`mined in block ${rc.blockNumber} (gas ${rc.gasUsed})`);
    } catch (e) { log("send failed: " + (e.shortMessage ?? e.reason ?? e.message)); }
  }

  // ── shell
  const header = el("header", {},
    el("h1", {}, "wrapper-aware swap"),
    el("p", { class: "muted" }, "eth/swap — swap the inner token, not the wrapper: unwrap → venue → wrap, one step per wrapper layer."),
    el("nav", {}, el("a", { href: "./index.html" }, "← all contracts")),
  );

  const controls = el("section", { class: "controls" },
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "chain"), chainSel),
      el("button", { type: "button", onclick: async () => {
        chainId = Number(chainSel.value);
        localStorage.setItem("swap.chain", String(chainId));
        await refreshProvider();
        log(`chain → ${chainId}`);
      } }, "switch"),
      el("button", { type: "button", onclick: async () => {
        if (!window.ethereum) { log("no EIP-1193 wallet found"); return; }
        try {
          const bp = new BrowserProvider(window.ethereum);
          await bp.send("eth_requestAccounts", []);
          signer = await bp.getSigner();
          provider = bp;
          const net = await bp.getNetwork();
          chainId = Number(net.chainId);
          chainSel.value = String(chainId);
          log(`connected ${await signer.getAddress()} on chain ${chainId}`);
        } catch (e) { log("wallet: " + (e.shortMessage ?? e.message)); }
      } }, "connect wallet"),
    ),
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "router"), routerInput),
      el("button", { type: "button", onclick: () => { routerAddr = routerInput.value.trim(); localStorage.setItem("swap.router", routerAddr); log("router set"); } }, "use"),
      el("label", {}, el("span", {}, "WETH"), wethInput),
      el("button", { type: "button", onclick: () => { wethAddr = wethInput.value.trim(); localStorage.setItem("swap.weth", wethAddr); log("weth set"); } }, "use"),
    ),
    el("h3", {}, "wrapper adapters (deployed from eth/swap)"),
    adapterRows,
    el("h3", {}, "venues"),
    venueRow("v2", "Uniswap v2 router"),
    venueRow("v3", "Uniswap v3 SwapRouter"),
    venueRow("v4", "Uniswap v4 PoolManager"),
  );

  renderAdapters();

  const route = el("section", { class: "controls" },
    el("h3", {}, "route"),
    el("div", { class: "row" }, el("label", {}, el("span", {}, "tokenIn"), tokenInInput),
      el("label", {}, el("span", {}, "tokenOut"), tokenOutInput)),
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "amountIn"), amountInput),
      el("label", {}, el("span", {}, "minOut"), minOutInput),
      el("label", {}, el("span", {}, "deadline"), deadlineInput)),
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "venue"), venueSel),
      el("label", {}, el("span", {}, "fee"), feeInput),
      el("label", {}, el("span", {}, "tickSpacing (v4)"), tickInput),
      el("label", {}, el("span", {}, "hooks (v4)"), hookInput),
      el("label", {}, el("span", {}, "limit (v4)"), limitInput)),
    el("div", { class: "row" },
      el("button", { type: "button", onclick: doPreview }, "build path"),
      el("button", { type: "button", onclick: doQuote }, "quote"),
      el("button", { type: "button", onclick: doApprove }, "approve"),
      el("button", { type: "button", onclick: doSend }, "send swapPath")),
    el("p", {}, status),
  );

  root.append(header, controls, route, el("h2", {}, "output"), out);
}

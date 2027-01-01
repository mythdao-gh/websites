// The shared mini-frontend runtime: one contract, one page.
//
// A page is generated from the Forge ABI (see scripts/gen-contracts.mjs): a
// JSON descriptor `{ project, name, abi, source }` plus a small HTML shell.
// This module renders every function of the ABI — views get a "read" button
// that returns the decoded output, mutating functions get inputs and a "send"
// button that goes through the connected wallet (EIP-1193 provider) — plus the
// events and errors of the ABI, and a bytecode-presence check at the address.
//
// Everything is client-side: ethers v6 with a read-only FallbackProvider for the
// selected chain when no wallet is connected, and the wallet's provider when one
// is.

import {
  BrowserProvider, Contract, Interface, JsonRpcProvider, formatUnits,
  getAddress, isAddress, keccak256,
} from "ethers";

/** Chains the frontends know, with a public RPC each (same list as the site). */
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

/** The canonical deployments, loaded from the generated `canonical.json`
 * (mirrored from mythdao-gh/deploy). Keys are the registry keys. */
export const CANONICAL = {};
export async function loadCanonical() {
  try {
    const res = await fetch(new URL("../canonical.json", import.meta.url));
    if (res.ok) Object.assign(CANONICAL, await res.json());
  } catch { /* the page still works with just an address */ }
  return CANONICAL;
}

// ── small DOM helpers ────────────────────────────────────────────────────────

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2).toLowerCase(), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null) continue;
    n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

const short = (s) => (typeof s === "string" && s.length > 20 ? `${s.slice(0, 10)}…${s.slice(-8)}` : String(s));
const fmt = (v) => {
  if (Array.isArray(v)) return `[${v.map(fmt).join(", ")}]`;
  if (typeof v === "bigint") return v.toString();
  if (v && typeof v === "object" && typeof v.toString === "function" && v.toString() !== "[object Object]") return v.toString();
  if (v && typeof v === "object") return JSON.stringify(v, (_, x) => (typeof x === "bigint" ? x.toString() : x));
  return String(v);
};

/** Does a registry key name this contract? Exact stem or exact-name match only
 * (a prefix match would put the Ziren terminal under an unrelated adapter). */
function keyMatches(key, name) {
  const k = key.toLowerCase();
  const n = name.toLowerCase();
  if (k === n) return true;
  // registry keys are like "multicall3", "entrypoint.v0.7", "factory.eip7997",
  // "ziren.compactShrink.keccak@5f6b89a": the stem before a version/@ suffix
  const stem = k.split(/[.@]/)[0];
  return stem === n;
}

// ── input guessing ───────────────────────────────────────────────────────────

/** A sensible default text for a Solidity input type. */
function defaultFor(type) {
  if (type === "address") return "";
  if (type === "bool") return "true";
  if (type === "string") return "";
  if (type === "bytes") return "0x";
  if (/^bytes\d+$/.test(type)) return "0x" + "00".repeat(parseInt(type.slice(5), 10));
  if (/^u?int\d*$/.test(type)) return "0";
  if (type.endsWith("[]")) return "";
  return "";
}

/** Coerce a text field to the value ethers expects for a Solidity type. */
function coerce(value, type) {
  const t = type.trim();
  if (t === "address") return getAddress(value.trim());
  if (t === "bool") return value.trim() === "true" || value.trim() === "1";
  if (t === "string") return value;
  if (t === "bytes") return value.trim();
  if (/^bytes\d+$/.test(t)) return value.trim();
  if (t.endsWith("[]")) {
    const inner = t.slice(0, -2);
    const body = value.trim().replace(/^\[|\]$/g, "");
    if (!body) return [];
    return body.split(",").map((x) => coerce(x.trim(), inner));
  }
  if (t.startsWith("tuple")) {
    // a JSON array of the components, in order
    const raw = JSON.parse(value);
    return raw;
  }
  // integer
  return value.trim() === "" ? 0n : BigInt(value.trim());
}

/** A human label + shape for one ABI input. */
function inputRow(param, path) {
  const name = param.name || path;
  const label = `${name} (${param.type})`;
  const inp = el("input", { type: "text", placeholder: defaultFor(param.type), value: "" });
  inp.dataset.param = name;
  return { label, inp, param };
}

// ── the page ─────────────────────────────────────────────────────────────────

export async function renderContractPage(root, descriptor) {
  const { project, name, abi, source } = descriptor;
  const iface = new Interface(abi);
  const fns = abi.filter((x) => x.type === "function");
  const events = abi.filter((x) => x.type === "event");
  const errors = abi.filter((x) => x.type === "error");

  const views = fns.filter((f) => f.stateMutability === "view" || f.stateMutability === "pure");
  const writes = fns.filter((f) => f.stateMutability !== "view" && f.stateMutability !== "pure");

  // ── state the page holds
  let chainId = Number(localStorage.getItem("mini.chain") || 1);
  let provider = null;
  let signer = null;
  let address = localStorage.getItem(`mini.addr.${project}.${name}`) || "";
  await loadCanonical();
  // a contract may match a registry key by name; the Ziren adapter also points at
  // the canonical terminal (its default), so show that address too
  const pairs = Object.entries(CANONICAL).map(([key, v]) => ({ key, ...v }));
  const direct = pairs.find((v) => keyMatches(v.key, name) || (v.name && v.name.toLowerCase() === name.toLowerCase()));
  const terminal = /ziren/i.test(name) ? pairs.find((v) => /^ziren\./i.test(v.key)) : null;
  const canonical = direct ?? terminal ?? null;

  const out = el("pre", { class: "out", id: "out" });
  const log = (...a) => { out.textContent = a.map(fmt).join(" ") + "\n" + out.textContent; };
  const status = el("span", { class: "status" });

  const addrInput = el("input", { type: "text", placeholder: "0x… contract address", value: address, size: 46 });
  const chainSel = el("select", {}, ...Object.entries(CHAINS).map(([id, c]) =>
    el("option", { value: id, ...(Number(id) === chainId ? { selected: "selected" } : {}) }, `${c.name} (${id})`)));
  const bytecodeInfo = el("span", { class: "muted" });

  async function refreshProvider() {
    if (signer) { provider = signer.provider; return; }
    provider = new JsonRpcProvider(CHAINS[chainId].rpc, chainId, { staticNetwork: true });
  }

  async function showCode() {
    if (!isAddress(address)) { bytecodeInfo.textContent = ""; return; }
    try {
      const code = await provider.getCode(address);
      bytecodeInfo.textContent = code === "0x"
        ? "no code at this address on this chain (a pending/counterfactual address, or the wrong chain)"
        : `${(code.length - 2) / 2} bytes of code — code hash ${keccak256(code).slice(0, 18)}…`;
      bytecodeInfo.className = code === "0x" ? "warn" : "ok";
    } catch (e) {
      bytecodeInfo.textContent = `could not read code: ${e.shortMessage ?? e.message}`;
      bytecodeInfo.className = "warn";
    }
  }

  // a contract instance (read: provider; write: signer)
  function contract(forWrite = false) {
    const runner = forWrite ? signer ?? provider : provider;
    return new Contract(address, abi, runner);
  }

  // ── one function row
  function fnRow(f, isWrite) {
    const inputs = (f.inputs || []).map((p, i) => inputRow(p, `${i}`));
    const payable = f.stateMutability === "payable";
    const valueInput = payable ? el("input", { type: "text", placeholder: "value in wei (0)", value: "0" }) : null;
    const output = el("span", { class: "result" });
    const button = el("button", { type: "button" }, isWrite ? "send" : "read");
    button.addEventListener("click", async () => {
      try {
        if (!isAddress(address)) throw new Error("set a contract address first");
        const args = inputs.map(({ inp, param }) => coerce(inp.value, param.type));
        const c = contract(isWrite);
        const fn = c.getFunction(f.name);
        if (!isWrite) {
          const res = await fn(...args);
          output.textContent = `→ ${fmt(res)}`;
          log(`${f.name} → ${fmt(res)}`);
        } else {
          if (!signer) throw new Error("connect a wallet to send");
          const opts = payable ? { value: BigInt(valueInput.value.trim() || "0") } : undefined;
          const tx = opts ? await fn(...args, opts) : await fn(...args);
          log(`${f.name}: tx ${tx.hash}`);
          output.textContent = `tx ${short(tx.hash)} — waiting…`;
          const rc = await tx.wait();
          output.textContent = `✓ mined in block ${rc.blockNumber} (gas ${rc.gasUsed})`;
          log(`${f.name}: mined block ${rc.blockNumber} gas ${rc.gasUsed}`);
        }
      } catch (e) {
        const msg = e.shortMessage ?? e.reason ?? e.message ?? String(e);
        output.textContent = `✗ ${msg}`;
        log(`${f.name}: ${msg}`);
      }
    });
    const sig = `${f.name}(${(f.inputs || []).map((i) => i.type).join(",")})`;
    return el("div", { class: "fn" },
      el("div", { class: "sig" }, el("code", {}, sig), " ", el("span", { class: "mut" }, f.stateMutability || "")),
      ...(inputs.length ? [el("div", { class: "inputs" }, ...inputs.map(({ label, inp }) =>
        el("label", {}, el("span", {}, label), inp)))] : []),
      ...(payable ? [el("div", { class: "inputs" }, el("label", {}, el("span", {}, "value (wei)"), valueInput))] : []),
      el("div", { class: "row" }, button, output),
    );
  }

  // ── the shell
  const header = el("header", {},
    el("h1", {}, name),
    el("p", { class: "muted" }, el("code", {}, project), " · ", el("span", {}, source)),
    el("nav", {}, el("a", { href: "../index.html" }, "← all contracts")),
  );

  const controls = el("section", { class: "controls" },
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "address"), addrInput),
      el("button", { type: "button", onclick: async () => {
        address = addrInput.value.trim();
        localStorage.setItem(`mini.addr.${project}.${name}`, address);
        await showCode();
      } }, "use"),
    ),
    el("div", { class: "row" },
      el("label", {}, el("span", {}, "chain"), chainSel),
      el("button", { type: "button", onclick: async () => {
        chainId = Number(chainSel.value);
        localStorage.setItem("mini.chain", String(chainId));
        await refreshProvider();
        await showCode();
      } }, "switch"),
      el("button", { type: "button", onclick: async () => {
        if (!window.ethereum) { log("no EIP-1193 wallet found"); return; }
        try {
          const bp = new BrowserProvider(window.ethereum);
          await bp.send("eth_requestAccounts", []);
          signer = await bp.getSigner();
          provider = bp;
          const net = await bp.getNetwork();
          log(`connected ${await signer.getAddress()} on chain ${net.chainId}`);
          chainSel.value = String(Number(net.chainId));
          chainId = Number(net.chainId);
          await showCode();
        } catch (e) { log("wallet: " + (e.shortMessage ?? e.message)); }
      } }, "connect wallet"),
    ),
    el("p", {}, status, bytecodeInfo),
  );

  if (canonical) {
    controls.append(el("p", { class: "muted" },
      "canonical deployment: ",
      el("button", { type: "button", onclick: async () => {
        addrInput.value = canonical.address;
        address = canonical.address;
        localStorage.setItem(`mini.addr.${project}.${name}`, address);
        await showCode();
      } }, `use ${short(canonical.address)}`),
      canonical.pending ? " (pending — recorded before its broadcast; no code yet)" : "",
    ));
  }

  const sections = [
    el("h2", {}, `read (${views.length})`),
    ...views.map((f) => fnRow(f, false)),
    el("h2", {}, `write (${writes.length})`),
    ...writes.map((f) => fnRow(f, true)),
    el("h2", {}, `events (${events.length})`),
    el("ul", { class: "abi-list" }, ...events.map((e) =>
      el("li", {}, el("code", {}, `${e.name}(${(e.inputs || []).map((i) => `${i.type} ${i.name}`).join(", ")})`)))),
    el("h2", {}, `errors (${errors.length})`),
    el("ul", { class: "abi-list" }, ...errors.map((e) =>
      el("li", {}, el("code", {}, `${e.name}(${(e.inputs || []).map((i) => i.type).join(", ")})`)))),
    el("h2", {}, "output"),
    out,
  ];

  root.append(header, controls, ...sections);

  await refreshProvider();
  await showCode();
}

/** The landing page: every contract, grouped by repo/project. */
export async function renderIndex(root, descriptors, meta = {}) {
  const byProject = new Map();
  for (const d of descriptors) {
    if (!byProject.has(d.project)) byProject.set(d.project, []);
    byProject.get(d.project).push(d);
  }
  const header = el("header", {},
    el("h1", {}, meta.title || "mythdao contracts"),
    el("p", { class: "muted" }, meta.description || "Mini frontends: one page per contract, generated from each contract's ABI."),
    el("nav", {},
      el("a", { href: "./swap.html" }, "wrapper-aware swap →"), " · ",
      el("a", { href: "./clearsign.html" }, "clear-sign preview →")),
  );
  const sections = [...byProject.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([project, ds]) =>
    el("section", {},
      el("h2", {}, project, " ", el("span", { class: "muted" }, `(${ds.length})`)),
      el("ul", { class: "contracts" }, ...ds.sort((a, b) => (a.name < b.name ? -1 : 1)).map((d) =>
        el("li", {},
          el("a", { href: `./pages/${d.project}/${d.name}.html` }, d.name),
          " ", el("span", { class: "muted" }, d.summary || ""),
        ))),
    ));
  root.append(header, ...sections);
}

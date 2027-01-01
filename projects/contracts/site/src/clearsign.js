// clearsign.js — the in-page clear-signing preview.
//
// Give a preimage sequence (hex) and a descriptor (the DSL IR, hex); the
// compiled Rust interpreter (wasm) walks the preimage, evaluates the predicates
// and returns the display fields — the same field list a hardware signer would
// show. The descriptor is the one the contract pins (descriptorHash) — the
// preview never invents a label.

import init, { interpret_hex } from "./clearsign-wasm/clearsign_dsl_wasm.js";
import { keccak256, toUtf8Bytes } from "ethers";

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

// ---- a tiny preimage encoder (leaf / composite) for the sample ----

function u64le(n) {
  let x = BigInt(n);
  const out = [];
  for (let i = 0; i < 8; i++) { out.push(Number(x & 0xffn)); x >>= 8n; }
  return out;
}
function leaf(bytes) {
  return [0x00, ...u64le(bytes.length), ...bytes];
}
function composite(tag, children) {
  const body = children.flat();
  return [tag, ...u64le(body.length), ...body];
}
function hexToBytes(h) {
  const s = h.replace(/^0x/, "");
  const out = [];
  for (let i = 0; i < s.length; i += 2) out.push(parseInt(s.slice(i, i + 2), 16));
  return out;
}
function bytesToHex(b) {
  return "0x" + b.map((x) => x.toString(16).padStart(2, "0")).join("");
}
function word(n) {
  let x = BigInt(n);
  const out = new Array(32).fill(0);
  for (let i = 31; i >= 0 && x > 0n; i--) { out[i] = Number(x & 0xffn); x >>= 8n; }
  return out;
}

/** A transfer(address to, uint256 value) calldata preimage, as a sequence. */
export function sampleTransferPreimage(to = "0x4444444444444444444444444444444444444444", value = 12345n) {
  const sel = hexToBytes(keccak256(toUtf8Bytes("transfer(address,uint256)")));
  const toWord = word(BigInt(to));
  const root = composite(0x01, [leaf(sel), leaf(toWord), leaf(word(value))]);
  return bytesToHex(root);
}

// the descriptor compiled from fixtures/transfer.json (erc7730-to-dsl.mjs)
export const SAMPLE_DESCRIPTOR_HEX = "0x01000000000001000000030000000800000073656c6563746f7202000000746f0500000076616c756502000000040105000400000053656e641400000053656e64207b76616c75657d20746f207b746f7d020000000001000000010500000076616c75650606000000416d6f756e740002000000060000007469636b657203000000544b4e08000000646563696d616c730200000031380000010000000102000000746f0202000000546f000000000000";

export async function renderClearsignPage(rootEl) {
  await init();
  const out = el("pre", { class: "out", id: "clearsign-out" });

  const preIn = el("textarea", { rows: 3, cols: 90, placeholder: "preimage sequence (hex)" });
  const descIn = el("textarea", { rows: 3, cols: 90, placeholder: "descriptor (DSL IR, hex)" });
  const thisIn = el("input", { type: "text", size: 46, placeholder: "the contract that pins this descriptor (for descriptorOf(this))", value: "0x000000000000000000000000000000000000c0de" });

  function show(json) {
    try {
      const d = JSON.parse(json);
      if (d.error) { out.textContent = "✗ " + d.error; return; }
      const lines = [`${d.intent}${d.intentInterpolated ? " — " + d.intentInterpolated : ""}`];
      for (const f of d.fields) lines.push(`  ${f.label}: ${f.value}`);
      out.textContent = lines.join("\n");
    } catch (e) {
      out.textContent = "✗ " + e.message;
    }
  }

  const btn = el("button", { type: "button", onclick: () => show(interpret_hex(preIn.value.trim(), descIn.value.trim(), thisIn.value.trim())) }, "interpret");
  const sampleBtn = el("button", { type: "button", onclick: () => { preIn.value = sampleTransferPreimage(); descIn.value = SAMPLE_DESCRIPTOR_HEX; } }, "sample");

  rootEl.append(
    el("header", {},
      el("h1", {}, "clear-sign preview"),
      el("p", { class: "muted" }, "eth/preimage + eth/clearsign — interpret a descriptor (empty) against a preimage sequence on-device (wasm)."),
      el("nav", {}, el("a", { href: "./index.html" }, "← all contracts")),
    ),
    el("section", { class: "controls" },
      el("div", {}, el("label", {}, el("span", {}, "preimage sequence (hex)"), preIn)),
      el("div", {}, el("label", {}, el("span", {}, "descriptor IR (hex)"), descIn)),
      el("div", { class: "row" }, el("label", {}, el("span", {}, "this"), thisIn), btn, sampleBtn),
    ),
    el("h2", {}, "display"),
    out,
  );
}

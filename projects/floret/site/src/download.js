// Download page: renders the signed artifact list and verifies it in the
// browser against the WOTS+C signature embedded at build time.
import { wotsVerify, unhex } from "@mythdao/websites-wots";

const SIG_DOMAIN = "mythdao.websites.artifacts.v1";
const tbody = document.querySelector("#artifacts tbody");
const sigEl = document.querySelector("#signature");
const enc = new TextEncoder();

/** The same canonical message the build signs (see packages/publish). */
function artifactMessageText(artifacts) {
  const lines = [...artifacts]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((a) => `${a.path}\t${a.sha256}\t${a.bytes}`);
  return `${SIG_DOMAIN}\n${lines.join("\n")}\n`;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verify(artifacts, signed) {
  const messageHex = await sha256Hex(artifactMessageText(artifacts));
  if (messageHex !== signed.message) return false;
  return wotsVerify(
    unhex(signed.publicParam),
    0,
    0,
    unhex(messageHex),
    { randomizer: unhex(signed.randomizer), values: signed.chainValues.map(unhex) },
    unhex(signed.leaf),
  );
}

async function load() {
  try {
    const res = await fetch("./artifacts.json");
    if (!res.ok) throw new Error(`artifacts.json: ${res.status}`);
    const { artifacts, signature } = await res.json();
    tbody.innerHTML = "";
    for (const a of artifacts) {
      const tr = document.createElement("tr");
      const size = a.bytes > 1024 ? `${(a.bytes / 1024).toFixed(1)} KiB` : `${a.bytes} B`;
      tr.innerHTML = `
        <td>${escapeHtml(a.build)}</td>
        <td>${escapeHtml(a.browser)}</td>
        <td><a href="./${escapeHtml(a.path)}" download>${escapeHtml(a.path.split("/").pop())}</a></td>
        <td>${size}</td>
        <td class="sha">${escapeHtml(a.sha256)}</td>`;
      tbody.append(tr);
    }
    const ok = await verify(artifacts, signature);
    sigEl.textContent = ok
      ? "Artifact list signature verified (WOTS+C, public key embedded in this site)."
      : "Artifact list signature INVALID — do not install these files.";
    sigEl.className = ok ? "ok" : "bad";
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="5" class="bad">${escapeHtml(String(error?.message ?? error))}</td></tr>`;
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

load();

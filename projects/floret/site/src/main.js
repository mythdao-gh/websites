// Landing page: connects to the site's own wallet host (service worker) via
// the floret client, mounts the wallet UI, and exposes the EIP-6963 provider.
import { mountFloret, floretRequest, floretProvider } from "./floret-client.js";

const statusEl = document.querySelector("#wallet-status");
const root = document.querySelector("#wallet-root");

async function connect() {
  try {
    const status = await floretRequest({ type: "status" });
    statusEl.textContent = status.unlocked
      ? `Wallet unlocked: ${status.address}`
      : "Wallet locked — unlock or create one below.";
    await mountFloret(root);
  } catch (error) {
    statusEl.textContent = `No wallet host: ${error?.message ?? error}`;
    statusEl.className = "bad";
  }
}

connect();
// The EIP-6963 provider is announced by floret-client.js on import.
export { floretProvider };

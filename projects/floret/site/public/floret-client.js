// src/link/activation.js
let turn = 0;
let turnScheduled = false;
/**
* The current microtask turn in the page realm. Every provider request issued
* in the same microtask shares it; it bumps once the microtask drains. The host
* keys its signature chain on this, because the host (a service worker) cannot
* observe the page's microtasks.
*/
function currentTurn() {
	const value = turn;
	if (!turnScheduled) {
		turnScheduled = true;
		const bump = () => {
			turn += 1;
			turnScheduled = false;
		};
		if (typeof queueMicrotask === "function") queueMicrotask(bump);
		else Promise.resolve().then(bump);
	}
	return value;
}
/** The witness for one provider request: transient activation + turn. */
function activationWitness(navigatorLike = globalThis.navigator) {
	return {
		activation: navigatorLike?.userActivation?.isActive === true,
		turn: currentTurn()
	};
}
function nextId() {
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
/** Create a request client over a MessagePort. */
function linkClient(port) {
	const pending = /* @__PURE__ */ new Map();
	const onMessage = (event) => {
		const msg = event.data ?? event;
		if (msg?.floret === "link-error") {
			for (const { reject } of pending.values()) reject(new Error(msg.error ?? "link failed"));
			pending.clear();
			return;
		}
		if (msg?.floret !== "link-response" || msg.version !== 1) return;
		const item = pending.get(msg.id);
		if (!item) return;
		pending.delete(msg.id);
		if (msg.ok) item.resolve(msg.result);
		else item.reject(Object.assign(new Error(msg.error), msg.code == null ? {} : { code: msg.code }));
	};
	const removeListener = addPortListener(port, onMessage);
	port.start?.();
	return {
		request(request) {
			const id = nextId();
			return new Promise((resolve, reject) => {
				pending.set(id, {
					resolve,
					reject
				});
				try {
					port.postMessage({
						floret: "link",
						version: 1,
						id,
						request
					});
				} catch (error) {
					pending.delete(id);
					reject(error);
				}
			});
		},
		close() {
			for (const { reject } of pending.values()) reject(/* @__PURE__ */ new Error("link closed"));
			pending.clear();
			removeListener();
			if (port.close) port.close();
			else port.disconnect?.();
		}
	};
}
function addPortListener(port, listener) {
	if (port.addEventListener) {
		port.addEventListener("message", listener);
		return () => port.removeEventListener("message", listener);
	}
	if (port.onMessage?.addListener) {
		const wrapped = (data) => listener({ data });
		port.onMessage.addListener(wrapped);
		return () => port.onMessage.removeListener(wrapped);
	}
	port.onmessage = listener;
	return () => {
		if (port.onmessage === listener) port.onmessage = null;
	};
}
/**
* Connect a page to a same-origin service worker. The worker receives a port
* through the initial MessageChannel transfer and remains the sole wallet
* host. Returns the shared frontend RPC client.
*/
async function connectServiceWorker({ navigatorLike = globalThis.navigator, timeoutMs = 2500 } = {}) {
	if (!navigatorLike?.serviceWorker) throw new Error("service workers are unavailable");
	let readyTimer;
	const worker = (await Promise.race([navigatorLike.serviceWorker.ready, new Promise((_, reject) => {
		readyTimer = setTimeout(() => reject(/* @__PURE__ */ new Error("service worker readiness timeout")), timeoutMs);
	})]).finally(() => clearTimeout(readyTimer))).active ?? navigatorLike.serviceWorker.controller;
	if (!worker) throw new Error("service worker is not controlling this page");
	const channel = new MessageChannel();
	const ready = new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			channel.port1.close();
			channel.port2.close();
			reject(/* @__PURE__ */ new Error("service worker link timeout"));
		}, timeoutMs);
		channel.port1.addEventListener("message", (event) => {
			if (event.data?.floret === "link-ready") {
				clearTimeout(timer);
				resolve();
			}
			if (event.data?.floret === "link-error") {
				clearTimeout(timer);
				reject(new Error(event.data.error));
			}
		});
		channel.port1.start();
	});
	try {
		worker.postMessage({
			floret: "link-connect",
			version: 1
		}, [channel.port2]);
		await ready;
		return linkClient(channel.port1);
	} catch (error) {
		channel.port1.close();
		channel.port2.close();
		throw error;
	}
}
// src/ui/index.js
/** A minimal virtual DOM node shared between the popup and the service worker. */
function vnode(tag, props, ...children) {
	return {
		tag,
		props: props ?? {},
		children
	};
}
// src/ui/vdom.js
/** Render a vnode to a real DOM node (web UI / popup). */
function render(node, doc = globalThis.document) {
	if (typeof node === "string" || typeof node === "number") return doc.createTextNode(String(node));
	const el = doc.createElement(node.tag);
	for (const [k, v] of Object.entries(node.props ?? {})) if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
	else el.setAttribute(k, String(v));
	for (const child of node.children ?? []) el.appendChild(render(child, doc));
	return el;
}
/** Rebuild a vnode tree from serialize() output. */
function deserialize(json) {
	if (typeof json === "string" && (json.length < 2 || !json.startsWith("{"))) return json;
	const n = typeof json === "string" ? JSON.parse(json) : json;
	return vnode(n.tag, n.props, ...(n.children ?? []).map(deserialize));
}
// src/runtime/frontend.js
async function mountWalletUi(root, request) {
	if (!root || typeof root.replaceChildren !== "function") throw new TypeError("a DOM root is required");
	const status = await request({ type: "status" });
	const response = await request({ type: "ui" });
	if (!response?.ui) throw new Error("wallet host returned no UI tree");
	const content = render(deserialize(response.ui));
	if (status.unlocked) {
		root.replaceChildren(content);
		return;
	}
	const document = root.ownerDocument ?? globalThis.document;
	const panel = document.createElement("section");
	const heading = document.createElement("h2");
	heading.textContent = "Unlock floret";
	const password = document.createElement("input");
	password.type = "password";
	password.autocomplete = "current-password";
	password.placeholder = "Wallet password";
	password.setAttribute("aria-label", "Wallet password");
	const unlock = document.createElement("button");
	unlock.type = "button";
	unlock.textContent = "Unlock saved wallet";
	const mnemonic = document.createElement("textarea");
	mnemonic.autocomplete = "off";
	mnemonic.placeholder = "Recovery phrase (only when importing a wallet)";
	mnemonic.setAttribute("aria-label", "Recovery phrase");
	const importWallet = document.createElement("button");
	importWallet.type = "button";
	importWallet.textContent = "Encrypt and import phrase";
	const feedback = document.createElement("p");
	feedback.setAttribute("role", "status");
	unlock.addEventListener("click", async () => {
		feedback.textContent = "";
		try {
			await request({
				type: "unlockSaved",
				password: password.value
			});
			await mountWalletUi(root, request);
		} catch (error) {
			feedback.textContent = error.message;
		}
	});
	importWallet.addEventListener("click", async () => {
		feedback.textContent = "";
		try {
			await request({
				type: "seal",
				mnemonic: mnemonic.value.trim(),
				password: password.value
			});
			await request({
				type: "unlockSaved",
				password: password.value
			});
			mnemonic.value = "";
			password.value = "";
			await mountWalletUi(root, request);
		} catch (error) {
			feedback.textContent = error.message;
		}
	});
	panel.append(heading, password, unlock, mnemonic, importWallet, feedback);
	root.replaceChildren(content, panel);
}
// src/link/provider.js
function installEip6963Provider({ connect, name = "floret", uuid = "floret-wallet", rdns = "xyz.floret", witness = activationWitness }) {
	let clientPromise;
	const client = () => clientPromise ??= Promise.resolve().then(connect);
	const provider = {
		request: async (request) => {
			const transport = await client();
			const envelope = {
				type: "provider",
				request: {
					method: request?.method,
					params: request?.params
				}
			};
			const w = witness();
			if (w.activation) envelope.activation = true;
			envelope.turn = w.turn;
			return transport.request(envelope).then((response) => {
				if (response && Object.hasOwn(response, "result")) return response.result;
				return response;
			});
		},
		on() {},
		removeListener() {}
	};
	const detail = Object.freeze({
		info: {
			uuid,
			name,
			icon: "data:image/svg+xml,<svg/>",
			rdns
		},
		provider
	});
	const announce = () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail }));
	window.addEventListener("eip6963:requestProvider", announce);
	announce();
	return {
		provider,
		close() {
			clientPromise?.then((transport) => transport.close?.()).catch(() => {});
		}
	};
}
/** Connect a page provider to a MessagePort offered by the isolated content script. */
function connectContentBridge({ windowLike = globalThis.window, timeoutMs = 3e3 } = {}) {
	if (!windowLike || typeof MessageChannel === "undefined") throw new Error("MessageChannel is unavailable");
	const channel = new MessageChannel();
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			channel.port1.close();
			channel.port2.close();
			reject(/* @__PURE__ */ new Error("extension link timeout"));
		}, timeoutMs);
		channel.port1.addEventListener("message", (event) => {
			if (event.data?.floret === "link-ready") {
				clearTimeout(timer);
				resolve({ port: channel.port1 });
			} else if (event.data?.floret === "link-error") {
				clearTimeout(timer);
				channel.port1.close();
				reject(new Error(event.data.error ?? "extension link failed"));
			}
		});
		channel.port1.start();
		try {
			windowLike.postMessage({
				source: "floret-page",
				type: "connect",
				version: 1
			}, windowLike.location.origin, [channel.port2]);
		} catch (error) {
			clearTimeout(timer);
			channel.port1.close();
			channel.port2.close();
			reject(error);
		}
	}).then(({ port }) => linkClient(port));
}
// link-site/client.js
let transport;
async function connectHost() {
	if (transport) return transport;
	if (!navigator.serviceWorker) throw new Error("service workers are unavailable");
	const swUrl = globalThis.FLORET_SERVICE_WORKER_URL ?? "/floret/floret-sw.js";
	const scope = globalThis.FLORET_SERVICE_WORKER_SCOPE ?? "/floret/";
	try {
		await navigator.serviceWorker.register(swUrl, {
			type: "module",
			scope
		});
	} catch {}
	try {
		transport = await connectServiceWorker();
		return transport;
	} catch (firstError) {
		await new Promise((resolve) => {
			const timer = setTimeout(resolve, 1200);
			navigator.serviceWorker.addEventListener("controllerchange", () => {
				clearTimeout(timer);
				resolve();
			}, { once: true });
		});
		try {
			transport = await connectServiceWorker();
			return transport;
		} catch {}
		try {
			transport = await connectContentBridge();
			return transport;
		} catch {
			throw firstError;
		}
	}
}
const linked = installEip6963Provider({ connect: connectHost });
async function floretRequest(request) {
	return (await connectHost()).request(request);
}
async function mountFloret(root) {
	const host = await connectHost();
	return mountWalletUi(root, (request) => host.request(request));
}
export { linked as floretProvider, floretRequest, mountFloret };

// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// src/loader/index.js
var Loader = class {
	constructor() {
		this.permissions = /* @__PURE__ */ new Map();
		this.modules = /* @__PURE__ */ new Map();
	}
	/**
	* Load a module with a capability grant. `factory` is a function receiving
	* the granted capabilities and returning the module's exposed API.
	* @param {string} name module id
	* @param {(caps: object) => object} factory builds the API from granted caps
	* @param {object} caps the capabilities to grant (subkey, ui, network, ...)
	*/
	load(name, factory, caps) {
		const api = factory(Object.freeze({ ...caps }));
		this.modules.set(name, {
			api,
			caps
		});
		return api;
	}
	/**
	* Expose a module's API under a permission. The API is reachable only once
	* the user grants the permission (granted once, revocable).
	*/
	exposeApi(apiName, moduleName, grant) {
		this.permissions.set(apiName, {
			granted: !!grant,
			grantee: moduleName
		});
	}
	requestApi(apiName) {
		const p = this.permissions.get(apiName);
		if (!p?.granted) throw new Error(`permission not granted: ${apiName}`);
		return this.modules.get(p.grantee)?.api;
	}
	revoke(apiName) {
		const p = this.permissions.get(apiName);
		if (p) p.granted = false;
	}
};
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/crypto.js
const crypto$3 = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/utils.js
/**
* Utilities for hex, bytes, CSPRNG.
* @module
*/
/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
/** Checks if something is Uint8Array. Be careful: nodejs Buffer will return true. */
function isBytes$3(a) {
	return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
/** Asserts something is positive integer. */
function anumber$3(n) {
	if (!Number.isSafeInteger(n) || n < 0) throw new Error("positive integer expected, got " + n);
}
/** Asserts something is Uint8Array. */
function abytes$3(b, ...lengths) {
	if (!isBytes$3(b)) throw new Error("Uint8Array expected");
	if (lengths.length > 0 && !lengths.includes(b.length)) throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
/** Asserts something is hash */
function ahash$1(h) {
	if (typeof h !== "function" || typeof h.create !== "function") throw new Error("Hash should be wrapped by utils.createHasher");
	anumber$3(h.outputLen);
	anumber$3(h.blockLen);
}
/** Asserts a hash instance has not been destroyed / finished */
function aexists$2(instance, checkFinished = true) {
	if (instance.destroyed) throw new Error("Hash instance has been destroyed");
	if (checkFinished && instance.finished) throw new Error("Hash#digest() has already been called");
}
/** Asserts output is properly-sized byte array */
function aoutput$2(out, instance) {
	abytes$3(out);
	const min = instance.outputLen;
	if (out.length < min) throw new Error("digestInto() expects output buffer of length at least " + min);
}
/** Cast u8 / u16 / u32 to u32. */
function u32$2(arr) {
	return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
/** Zeroize a byte array. Warning: JS provides no guarantees. */
function clean$2(...arrays) {
	for (let i = 0; i < arrays.length; i++) arrays[i].fill(0);
}
/** Create DataView of an array for easy byte-level manipulation. */
function createView$3(arr) {
	return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
/** The rotate right (circular right shift) operation for uint32 */
function rotr$2(word, shift) {
	return word << 32 - shift | word >>> shift;
}
/** The rotate left (circular left shift) operation for uint32 */
function rotl$3(word, shift) {
	return word << shift | word >>> 32 - shift >>> 0;
}
/** The byte swap operation for uint32 */
function byteSwap(word) {
	return word << 24 & 0xff000000 | word << 8 & 0xff0000 | word >>> 8 & 65280 | word >>> 24 & 255;
}
/** In place byte swap for Uint32Array */
function byteSwap32(arr) {
	for (let i = 0; i < arr.length; i++) arr[i] = byteSwap(arr[i]);
	return arr;
}
const swap32IfBE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)() ? (u) => u : byteSwap32;
const hasHexBuiltin$2 = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")();
const hexes$2 = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
/**
* Convert byte array to hex string. Uses built-in function, when available.
* @example bytesToHex(Uint8Array.from([0xca, 0xfe, 0x01, 0x23])) // 'cafe0123'
*/
function bytesToHex$2(bytes) {
	abytes$3(bytes);
	if (hasHexBuiltin$2) return bytes.toHex();
	let hex = "";
	for (let i = 0; i < bytes.length; i++) hex += hexes$2[bytes[i]];
	return hex;
}
const asciis$1 = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function asciiToBase16$1(ch) {
	if (ch >= asciis$1._0 && ch <= asciis$1._9) return ch - asciis$1._0;
	if (ch >= asciis$1.A && ch <= asciis$1.F) return ch - (asciis$1.A - 10);
	if (ch >= asciis$1.a && ch <= asciis$1.f) return ch - (asciis$1.a - 10);
}
/**
* Convert hex string to byte array. Uses built-in function, when available.
* @example hexToBytes('cafe0123') // Uint8Array.from([0xca, 0xfe, 0x01, 0x23])
*/
function hexToBytes$2(hex) {
	if (typeof hex !== "string") throw new Error("hex string expected, got " + typeof hex);
	if (hasHexBuiltin$2) return Uint8Array.fromHex(hex);
	const hl = hex.length;
	const al = hl / 2;
	if (hl % 2) throw new Error("hex string expected, got unpadded hex of length " + hl);
	const array = new Uint8Array(al);
	for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
		const n1 = asciiToBase16$1(hex.charCodeAt(hi));
		const n2 = asciiToBase16$1(hex.charCodeAt(hi + 1));
		if (n1 === void 0 || n2 === void 0) {
			const char = hex[hi] + hex[hi + 1];
			throw new Error("hex string expected, got non-hex character \"" + char + "\" at index " + hi);
		}
		array[ai] = n1 * 16 + n2;
	}
	return array;
}
/**
* Converts string to bytes using UTF8 encoding.
* @example utf8ToBytes('abc') // Uint8Array.from([97, 98, 99])
*/
function utf8ToBytes$4(str) {
	if (typeof str !== "string") throw new Error("string expected");
	return new Uint8Array(new TextEncoder().encode(str));
}
/**
* Normalizes (non-hex) string or Uint8Array to Uint8Array.
* Warning: when Uint8Array is passed, it would NOT get copied.
* Keep in mind for future mutable operations.
*/
function toBytes$3(data) {
	if (typeof data === "string") data = utf8ToBytes$4(data);
	abytes$3(data);
	return data;
}
/**
* Helper for KDFs: consumes uint8array or string.
* When string is passed, does utf8 decoding, using TextDecoder.
*/
function kdfInputToBytes(data) {
	if (typeof data === "string") data = utf8ToBytes$4(data);
	abytes$3(data);
	return data;
}
/** Copies several Uint8Arrays into one. */
function concatBytes$3(...arrays) {
	let sum = 0;
	for (let i = 0; i < arrays.length; i++) {
		const a = arrays[i];
		abytes$3(a);
		sum += a.length;
	}
	const res = new Uint8Array(sum);
	for (let i = 0, pad = 0; i < arrays.length; i++) {
		const a = arrays[i];
		res.set(a, pad);
		pad += a.length;
	}
	return res;
}
function checkOpts$2(defaults, opts) {
	if (opts !== void 0 && {}.toString.call(opts) !== "[object Object]") throw new Error("options should be object or undefined");
	return Object.assign(defaults, opts);
}
/** For runtime check if class implements interface */
var Hash$2 = class {};
/** Wraps hash function, creating an interface on top of it */
function createHasher$1(hashCons) {
	const hashC = (msg) => hashCons().update(toBytes$3(msg)).digest();
	const tmp = hashCons();
	hashC.outputLen = tmp.outputLen;
	hashC.blockLen = tmp.blockLen;
	hashC.create = () => hashCons();
	return hashC;
}
/** Cryptographically secure PRNG. Uses internal OS-level `crypto.getRandomValues`. */
function randomBytes$4(bytesLength = 32) {
	if (crypto$3 && typeof crypto$3.getRandomValues === "function") return crypto$3.getRandomValues(new Uint8Array(bytesLength));
	if (crypto$3 && typeof crypto$3.randomBytes === "function") return Uint8Array.from(crypto$3.randomBytes(bytesLength));
	throw new Error("crypto.getRandomValues must be defined");
}
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/hmac.js
/**
* HMAC: RFC2104 message authentication code.
* @module
*/
var HMAC$2 = class extends Hash$2 {
	constructor(hash, _key) {
		super();
		this.finished = false;
		this.destroyed = false;
		ahash$1(hash);
		const key = toBytes$3(_key);
		this.iHash = hash.create();
		if (typeof this.iHash.update !== "function") throw new Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen;
		this.outputLen = this.iHash.outputLen;
		const blockLen = this.blockLen;
		const pad = new Uint8Array(blockLen);
		pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
		for (let i = 0; i < pad.length; i++) pad[i] ^= 54;
		this.iHash.update(pad);
		this.oHash = hash.create();
		for (let i = 0; i < pad.length; i++) pad[i] ^= 106;
		this.oHash.update(pad);
		clean$2(pad);
	}
	update(buf) {
		aexists$2(this);
		this.iHash.update(buf);
		return this;
	}
	digestInto(out) {
		aexists$2(this);
		abytes$3(out, this.outputLen);
		this.finished = true;
		this.iHash.digestInto(out);
		this.oHash.update(out);
		this.oHash.digestInto(out);
		this.destroy();
	}
	digest() {
		const out = new Uint8Array(this.oHash.outputLen);
		this.digestInto(out);
		return out;
	}
	_cloneInto(to) {
		to || (to = Object.create(Object.getPrototypeOf(this), {}));
		const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
		to = to;
		to.finished = finished;
		to.destroyed = destroyed;
		to.blockLen = blockLen;
		to.outputLen = outputLen;
		to.oHash = oHash._cloneInto(to.oHash);
		to.iHash = iHash._cloneInto(to.iHash);
		return to;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = true;
		this.oHash.destroy();
		this.iHash.destroy();
	}
};
/**
* HMAC: RFC2104 message authentication code.
* @param hash - function that would be used e.g. sha256
* @param key - message key
* @param message - message data
* @example
* import { hmac } from '@noble/hashes/hmac';
* import { sha256 } from '@noble/hashes/sha2';
* const mac1 = hmac(sha256, 'key', 'message');
*/
const hmac$2 = (hash, key, message) => new HMAC$2(hash, key).update(message).digest();
hmac$2.create = (hash, key) => new HMAC$2(hash, key);
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/pbkdf2.js
/**
* PBKDF (RFC 2898). Can be used to create a key from password and salt.
* @module
*/
function pbkdf2Init$1(hash, _password, _salt, _opts) {
	ahash$1(hash);
	const { c, dkLen, asyncTick } = checkOpts$2({
		dkLen: 32,
		asyncTick: 10
	}, _opts);
	anumber$3(c);
	anumber$3(dkLen);
	anumber$3(asyncTick);
	if (c < 1) throw new Error("iterations (c) should be >= 1");
	const password = kdfInputToBytes(_password);
	const salt = kdfInputToBytes(_salt);
	const DK = new Uint8Array(dkLen);
	const PRF = hmac$2.create(hash, password);
	return {
		c,
		dkLen,
		asyncTick,
		DK,
		PRF,
		PRFSalt: PRF._cloneInto().update(salt)
	};
}
function pbkdf2Output$1(PRF, PRFSalt, DK, prfW, u) {
	PRF.destroy();
	PRFSalt.destroy();
	if (prfW) prfW.destroy();
	clean$2(u);
	return DK;
}
/**
* PBKDF2-HMAC: RFC 2898 key derivation function
* @param hash - hash function that would be used e.g. sha256
* @param password - password from which a derived key is generated
* @param salt - cryptographic salt
* @param opts - {c, dkLen} where c is work factor and dkLen is output message size
* @example
* const key = pbkdf2(sha256, 'password', 'salt', { dkLen: 32, c: Math.pow(2, 18) });
*/
function pbkdf2$2(hash, password, salt, opts) {
	const { c, dkLen, DK, PRF, PRFSalt } = pbkdf2Init$1(hash, password, salt, opts);
	let prfW;
	const arr = /* @__PURE__ */ new Uint8Array(4);
	const view = createView$3(arr);
	const u = new Uint8Array(PRF.outputLen);
	for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += PRF.outputLen) {
		const Ti = DK.subarray(pos, pos + PRF.outputLen);
		view.setInt32(0, ti, false);
		(prfW = PRFSalt._cloneInto(prfW)).update(arr).digestInto(u);
		Ti.set(u.subarray(0, Ti.length));
		for (let ui = 1; ui < c; ui++) {
			PRF._cloneInto(prfW).update(u).digestInto(u);
			for (let i = 0; i < Ti.length; i++) Ti[i] ^= u[i];
		}
	}
	return pbkdf2Output$1(PRF, PRFSalt, DK, prfW, u);
}
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/_md.js
/**
* Internal Merkle-Damgard hash utils.
* @module
*/
/** Polyfill for Safari 14. https://caniuse.com/mdn-javascript_builtins_dataview_setbiguint64 */
function setBigUint64$3(view, byteOffset, value, isLE) {
	if (typeof view.setBigUint64 === "function") return view.setBigUint64(byteOffset, value, isLE);
	const _32n = BigInt(32);
	const _u32_max = BigInt(0xffffffff);
	const wh = Number(value >> _32n & _u32_max);
	const wl = Number(value & _u32_max);
	const h = isLE ? 4 : 0;
	const l = isLE ? 0 : 4;
	view.setUint32(byteOffset + h, wh, isLE);
	view.setUint32(byteOffset + l, wl, isLE);
}
/** Choice: a ? b : c */
function Chi$2(a, b, c) {
	return a & b ^ ~a & c;
}
/** Majority function, true if any two inputs is true. */
function Maj$2(a, b, c) {
	return a & b ^ a & c ^ b & c;
}
/**
* Merkle-Damgard hash construction base class.
* Could be used to create MD5, RIPEMD, SHA1, SHA2.
*/
var HashMD$1 = class extends Hash$2 {
	constructor(blockLen, outputLen, padOffset, isLE) {
		super();
		this.finished = false;
		this.length = 0;
		this.pos = 0;
		this.destroyed = false;
		this.blockLen = blockLen;
		this.outputLen = outputLen;
		this.padOffset = padOffset;
		this.isLE = isLE;
		this.buffer = new Uint8Array(blockLen);
		this.view = createView$3(this.buffer);
	}
	update(data) {
		aexists$2(this);
		data = toBytes$3(data);
		abytes$3(data);
		const { view, buffer, blockLen } = this;
		const len = data.length;
		for (let pos = 0; pos < len;) {
			const take = Math.min(blockLen - this.pos, len - pos);
			if (take === blockLen) {
				const dataView = createView$3(data);
				for (; blockLen <= len - pos; pos += blockLen) this.process(dataView, pos);
				continue;
			}
			buffer.set(data.subarray(pos, pos + take), this.pos);
			this.pos += take;
			pos += take;
			if (this.pos === blockLen) {
				this.process(view, 0);
				this.pos = 0;
			}
		}
		this.length += data.length;
		this.roundClean();
		return this;
	}
	digestInto(out) {
		aexists$2(this);
		aoutput$2(out, this);
		this.finished = true;
		const { buffer, view, blockLen, isLE } = this;
		let { pos } = this;
		buffer[pos++] = 128;
		clean$2(this.buffer.subarray(pos));
		if (this.padOffset > blockLen - pos) {
			this.process(view, 0);
			pos = 0;
		}
		for (let i = pos; i < blockLen; i++) buffer[i] = 0;
		setBigUint64$3(view, blockLen - 8, BigInt(this.length * 8), isLE);
		this.process(view, 0);
		const oview = createView$3(out);
		const len = this.outputLen;
		if (len % 4) throw new Error("_sha2: outputLen should be aligned to 32bit");
		const outLen = len / 4;
		const state = this.get();
		if (outLen > state.length) throw new Error("_sha2: outputLen bigger than state");
		for (let i = 0; i < outLen; i++) oview.setUint32(4 * i, state[i], isLE);
	}
	digest() {
		const { buffer, outputLen } = this;
		this.digestInto(buffer);
		const res = buffer.slice(0, outputLen);
		this.destroy();
		return res;
	}
	_cloneInto(to) {
		to || (to = new this.constructor());
		to.set(...this.get());
		const { blockLen, buffer, length, finished, destroyed, pos } = this;
		to.destroyed = destroyed;
		to.finished = finished;
		to.length = length;
		to.pos = pos;
		if (length % blockLen) to.buffer.set(buffer);
		return to;
	}
	clone() {
		return this._cloneInto();
	}
};
/**
* Initial SHA-2 state: fractional parts of square roots of first 16 primes 2..53.
* Check out `test/misc/sha2-gen-iv.js` for recomputation guide.
*/
/** Initial SHA256 state. Bits 0..32 of frac part of sqrt of primes 2..19 */
const SHA256_IV$1 = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]);
/** Initial SHA512 state. Bits 0..64 of frac part of sqrt of primes 2..19 */
const SHA512_IV$1 = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xf3bcc908,
	0xbb67ae85,
	0x84caa73b,
	0x3c6ef372,
	0xfe94f82b,
	0xa54ff53a,
	0x5f1d36f1,
	0x510e527f,
	0xade682d1,
	0x9b05688c,
	725511199,
	528734635,
	0xfb41bd6b,
	0x5be0cd19,
	327033209
]);
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/_u64.js
/**
* Internal helpers for u64. BigUint64Array is too slow as per 2025, so we implement it using Uint32Array.
* @todo re-check https://issues.chromium.org/issues/42212588
* @module
*/
const U32_MASK64$2 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
const _32n$2 = /* @__PURE__ */ BigInt(32);
function fromBig$2(n, le = false) {
	if (le) return {
		h: Number(n & U32_MASK64$2),
		l: Number(n >> _32n$2 & U32_MASK64$2)
	};
	return {
		h: Number(n >> _32n$2 & U32_MASK64$2) | 0,
		l: Number(n & U32_MASK64$2) | 0
	};
}
function split$2(lst, le = false) {
	const len = lst.length;
	let Ah = new Uint32Array(len);
	let Al = new Uint32Array(len);
	for (let i = 0; i < len; i++) {
		const { h, l } = fromBig$2(lst[i], le);
		[Ah[i], Al[i]] = [h, l];
	}
	return [Ah, Al];
}
const shrSH$2 = (h, _l, s) => h >>> s;
const shrSL$2 = (h, l, s) => h << 32 - s | l >>> s;
const rotrSH$2 = (h, l, s) => h >>> s | l << 32 - s;
const rotrSL$2 = (h, l, s) => h << 32 - s | l >>> s;
const rotrBH$2 = (h, l, s) => h << 64 - s | l >>> s - 32;
const rotrBL$2 = (h, l, s) => h >>> s - 32 | l << 64 - s;
function add$2(Ah, Al, Bh, Bl) {
	const l = (Al >>> 0) + (Bl >>> 0);
	return {
		h: Ah + Bh + (l / 2 ** 32 | 0) | 0,
		l: l | 0
	};
}
const add3L$2 = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
const add3H$2 = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
const add4L$2 = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
const add4H$2 = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
const add5L$2 = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
const add5H$2 = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/sha2.js
/**
* SHA2 hash function. A.k.a. sha256, sha384, sha512, sha512_224, sha512_256.
* SHA256 is the fastest hash implementable in JS, even faster than Blake3.
* Check out [RFC 4634](https://datatracker.ietf.org/doc/html/rfc4634) and
* [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf).
* @module
*/
/**
* Round constants:
* First 32 bits of fractional parts of the cube roots of the first 64 primes 2..311)
*/
const SHA256_K$2 = /* @__PURE__ */ Uint32Array.from([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]);
/** Reusable temporary buffer. "W" comes straight from spec. */
const SHA256_W$2 = /* @__PURE__ */ new Uint32Array(64);
var SHA256$2 = class extends HashMD$1 {
	constructor(outputLen = 32) {
		super(64, outputLen, 8, false);
		this.A = SHA256_IV$1[0] | 0;
		this.B = SHA256_IV$1[1] | 0;
		this.C = SHA256_IV$1[2] | 0;
		this.D = SHA256_IV$1[3] | 0;
		this.E = SHA256_IV$1[4] | 0;
		this.F = SHA256_IV$1[5] | 0;
		this.G = SHA256_IV$1[6] | 0;
		this.H = SHA256_IV$1[7] | 0;
	}
	get() {
		const { A, B, C, D, E, F, G, H } = this;
		return [
			A,
			B,
			C,
			D,
			E,
			F,
			G,
			H
		];
	}
	set(A, B, C, D, E, F, G, H) {
		this.A = A | 0;
		this.B = B | 0;
		this.C = C | 0;
		this.D = D | 0;
		this.E = E | 0;
		this.F = F | 0;
		this.G = G | 0;
		this.H = H | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) SHA256_W$2[i] = view.getUint32(offset, false);
		for (let i = 16; i < 64; i++) {
			const W15 = SHA256_W$2[i - 15];
			const W2 = SHA256_W$2[i - 2];
			const s0 = rotr$2(W15, 7) ^ rotr$2(W15, 18) ^ W15 >>> 3;
			const s1 = rotr$2(W2, 17) ^ rotr$2(W2, 19) ^ W2 >>> 10;
			SHA256_W$2[i] = s1 + SHA256_W$2[i - 7] + s0 + SHA256_W$2[i - 16] | 0;
		}
		let { A, B, C, D, E, F, G, H } = this;
		for (let i = 0; i < 64; i++) {
			const sigma1 = rotr$2(E, 6) ^ rotr$2(E, 11) ^ rotr$2(E, 25);
			const T1 = H + sigma1 + Chi$2(E, F, G) + SHA256_K$2[i] + SHA256_W$2[i] | 0;
			const T2 = (rotr$2(A, 2) ^ rotr$2(A, 13) ^ rotr$2(A, 22)) + Maj$2(A, B, C) | 0;
			H = G;
			G = F;
			F = E;
			E = D + T1 | 0;
			D = C;
			C = B;
			B = A;
			A = T1 + T2 | 0;
		}
		A = A + this.A | 0;
		B = B + this.B | 0;
		C = C + this.C | 0;
		D = D + this.D | 0;
		E = E + this.E | 0;
		F = F + this.F | 0;
		G = G + this.G | 0;
		H = H + this.H | 0;
		this.set(A, B, C, D, E, F, G, H);
	}
	roundClean() {
		clean$2(SHA256_W$2);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0);
		clean$2(this.buffer);
	}
};
const K512$1 = /* @__PURE__ */ (() => split$2([
	"0x428a2f98d728ae22",
	"0x7137449123ef65cd",
	"0xb5c0fbcfec4d3b2f",
	"0xe9b5dba58189dbbc",
	"0x3956c25bf348b538",
	"0x59f111f1b605d019",
	"0x923f82a4af194f9b",
	"0xab1c5ed5da6d8118",
	"0xd807aa98a3030242",
	"0x12835b0145706fbe",
	"0x243185be4ee4b28c",
	"0x550c7dc3d5ffb4e2",
	"0x72be5d74f27b896f",
	"0x80deb1fe3b1696b1",
	"0x9bdc06a725c71235",
	"0xc19bf174cf692694",
	"0xe49b69c19ef14ad2",
	"0xefbe4786384f25e3",
	"0x0fc19dc68b8cd5b5",
	"0x240ca1cc77ac9c65",
	"0x2de92c6f592b0275",
	"0x4a7484aa6ea6e483",
	"0x5cb0a9dcbd41fbd4",
	"0x76f988da831153b5",
	"0x983e5152ee66dfab",
	"0xa831c66d2db43210",
	"0xb00327c898fb213f",
	"0xbf597fc7beef0ee4",
	"0xc6e00bf33da88fc2",
	"0xd5a79147930aa725",
	"0x06ca6351e003826f",
	"0x142929670a0e6e70",
	"0x27b70a8546d22ffc",
	"0x2e1b21385c26c926",
	"0x4d2c6dfc5ac42aed",
	"0x53380d139d95b3df",
	"0x650a73548baf63de",
	"0x766a0abb3c77b2a8",
	"0x81c2c92e47edaee6",
	"0x92722c851482353b",
	"0xa2bfe8a14cf10364",
	"0xa81a664bbc423001",
	"0xc24b8b70d0f89791",
	"0xc76c51a30654be30",
	"0xd192e819d6ef5218",
	"0xd69906245565a910",
	"0xf40e35855771202a",
	"0x106aa07032bbd1b8",
	"0x19a4c116b8d2d0c8",
	"0x1e376c085141ab53",
	"0x2748774cdf8eeb99",
	"0x34b0bcb5e19b48a8",
	"0x391c0cb3c5c95a63",
	"0x4ed8aa4ae3418acb",
	"0x5b9cca4f7763e373",
	"0x682e6ff3d6b2b8a3",
	"0x748f82ee5defb2fc",
	"0x78a5636f43172f60",
	"0x84c87814a1f0ab72",
	"0x8cc702081a6439ec",
	"0x90befffa23631e28",
	"0xa4506cebde82bde9",
	"0xbef9a3f7b2c67915",
	"0xc67178f2e372532b",
	"0xca273eceea26619c",
	"0xd186b8c721c0c207",
	"0xeada7dd6cde0eb1e",
	"0xf57d4f7fee6ed178",
	"0x06f067aa72176fba",
	"0x0a637dc5a2c898a6",
	"0x113f9804bef90dae",
	"0x1b710b35131c471b",
	"0x28db77f523047d84",
	"0x32caab7b40c72493",
	"0x3c9ebe0a15c9bebc",
	"0x431d67c49c100d4c",
	"0x4cc5d4becb3e42b6",
	"0x597f299cfc657e2a",
	"0x5fcb6fab3ad6faec",
	"0x6c44198c4a475817"
].map((n) => BigInt(n))))();
const SHA512_Kh$2 = /* @__PURE__ */ (() => K512$1[0])();
const SHA512_Kl$2 = /* @__PURE__ */ (() => K512$1[1])();
const SHA512_W_H$2 = /* @__PURE__ */ new Uint32Array(80);
const SHA512_W_L$2 = /* @__PURE__ */ new Uint32Array(80);
var SHA512$2 = class extends HashMD$1 {
	constructor(outputLen = 64) {
		super(128, outputLen, 16, false);
		this.Ah = SHA512_IV$1[0] | 0;
		this.Al = SHA512_IV$1[1] | 0;
		this.Bh = SHA512_IV$1[2] | 0;
		this.Bl = SHA512_IV$1[3] | 0;
		this.Ch = SHA512_IV$1[4] | 0;
		this.Cl = SHA512_IV$1[5] | 0;
		this.Dh = SHA512_IV$1[6] | 0;
		this.Dl = SHA512_IV$1[7] | 0;
		this.Eh = SHA512_IV$1[8] | 0;
		this.El = SHA512_IV$1[9] | 0;
		this.Fh = SHA512_IV$1[10] | 0;
		this.Fl = SHA512_IV$1[11] | 0;
		this.Gh = SHA512_IV$1[12] | 0;
		this.Gl = SHA512_IV$1[13] | 0;
		this.Hh = SHA512_IV$1[14] | 0;
		this.Hl = SHA512_IV$1[15] | 0;
	}
	get() {
		const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		return [
			Ah,
			Al,
			Bh,
			Bl,
			Ch,
			Cl,
			Dh,
			Dl,
			Eh,
			El,
			Fh,
			Fl,
			Gh,
			Gl,
			Hh,
			Hl
		];
	}
	set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
		this.Ah = Ah | 0;
		this.Al = Al | 0;
		this.Bh = Bh | 0;
		this.Bl = Bl | 0;
		this.Ch = Ch | 0;
		this.Cl = Cl | 0;
		this.Dh = Dh | 0;
		this.Dl = Dl | 0;
		this.Eh = Eh | 0;
		this.El = El | 0;
		this.Fh = Fh | 0;
		this.Fl = Fl | 0;
		this.Gh = Gh | 0;
		this.Gl = Gl | 0;
		this.Hh = Hh | 0;
		this.Hl = Hl | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) {
			SHA512_W_H$2[i] = view.getUint32(offset);
			SHA512_W_L$2[i] = view.getUint32(offset += 4);
		}
		for (let i = 16; i < 80; i++) {
			const W15h = SHA512_W_H$2[i - 15] | 0;
			const W15l = SHA512_W_L$2[i - 15] | 0;
			const s0h = rotrSH$2(W15h, W15l, 1) ^ rotrSH$2(W15h, W15l, 8) ^ shrSH$2(W15h, W15l, 7);
			const s0l = rotrSL$2(W15h, W15l, 1) ^ rotrSL$2(W15h, W15l, 8) ^ shrSL$2(W15h, W15l, 7);
			const W2h = SHA512_W_H$2[i - 2] | 0;
			const W2l = SHA512_W_L$2[i - 2] | 0;
			const s1h = rotrSH$2(W2h, W2l, 19) ^ rotrBH$2(W2h, W2l, 61) ^ shrSH$2(W2h, W2l, 6);
			const s1l = rotrSL$2(W2h, W2l, 19) ^ rotrBL$2(W2h, W2l, 61) ^ shrSL$2(W2h, W2l, 6);
			const SUMl = add4L$2(s0l, s1l, SHA512_W_L$2[i - 7], SHA512_W_L$2[i - 16]);
			const SUMh = add4H$2(SUMl, s0h, s1h, SHA512_W_H$2[i - 7], SHA512_W_H$2[i - 16]);
			SHA512_W_H$2[i] = SUMh | 0;
			SHA512_W_L$2[i] = SUMl | 0;
		}
		let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		for (let i = 0; i < 80; i++) {
			const sigma1h = rotrSH$2(Eh, El, 14) ^ rotrSH$2(Eh, El, 18) ^ rotrBH$2(Eh, El, 41);
			const sigma1l = rotrSL$2(Eh, El, 14) ^ rotrSL$2(Eh, El, 18) ^ rotrBL$2(Eh, El, 41);
			const CHIh = Eh & Fh ^ ~Eh & Gh;
			const CHIl = El & Fl ^ ~El & Gl;
			const T1ll = add5L$2(Hl, sigma1l, CHIl, SHA512_Kl$2[i], SHA512_W_L$2[i]);
			const T1h = add5H$2(T1ll, Hh, sigma1h, CHIh, SHA512_Kh$2[i], SHA512_W_H$2[i]);
			const T1l = T1ll | 0;
			const sigma0h = rotrSH$2(Ah, Al, 28) ^ rotrBH$2(Ah, Al, 34) ^ rotrBH$2(Ah, Al, 39);
			const sigma0l = rotrSL$2(Ah, Al, 28) ^ rotrBL$2(Ah, Al, 34) ^ rotrBL$2(Ah, Al, 39);
			const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
			const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
			Hh = Gh | 0;
			Hl = Gl | 0;
			Gh = Fh | 0;
			Gl = Fl | 0;
			Fh = Eh | 0;
			Fl = El | 0;
			({h: Eh, l: El} = add$2(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
			Dh = Ch | 0;
			Dl = Cl | 0;
			Ch = Bh | 0;
			Cl = Bl | 0;
			Bh = Ah | 0;
			Bl = Al | 0;
			const All = add3L$2(T1l, sigma0l, MAJl);
			Ah = add3H$2(All, T1h, sigma0h, MAJh);
			Al = All | 0;
		}
		({h: Ah, l: Al} = add$2(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
		({h: Bh, l: Bl} = add$2(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
		({h: Ch, l: Cl} = add$2(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
		({h: Dh, l: Dl} = add$2(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
		({h: Eh, l: El} = add$2(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
		({h: Fh, l: Fl} = add$2(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
		({h: Gh, l: Gl} = add$2(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
		({h: Hh, l: Hl} = add$2(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
		this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
	}
	roundClean() {
		clean$2(SHA512_W_H$2, SHA512_W_L$2);
	}
	destroy() {
		clean$2(this.buffer);
		this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
};
/**
* SHA2-256 hash function from RFC 4634.
*
* It is the fastest JS hash, even faster than Blake3.
* To break sha256 using birthday attack, attackers need to try 2^128 hashes.
* BTC network is doing 2^70 hashes/sec (2^95 hashes/year) as per 2025.
*/
const sha256$3 = /* @__PURE__ */ createHasher$1(() => new SHA256$2());
/** SHA2-512 hash function from RFC 4634. */
const sha512$4 = /* @__PURE__ */ createHasher$1(() => new SHA512$2());
// node_modules/.pnpm/@scure+base@1.2.6/node_modules/@scure/base/lib/esm/index.js
/*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function isBytes$2(a) {
	return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function isArrayOf(isString, arr) {
	if (!Array.isArray(arr)) return false;
	if (arr.length === 0) return true;
	if (isString) return arr.every((item) => typeof item === "string");
	else return arr.every((item) => Number.isSafeInteger(item));
}
function afn(input) {
	if (typeof input !== "function") throw new Error("function expected");
	return true;
}
function astr(label, input) {
	if (typeof input !== "string") throw new Error(`${label}: string expected`);
	return true;
}
function anumber$2(n) {
	if (!Number.isSafeInteger(n)) throw new Error(`invalid integer: ${n}`);
}
function aArr(input) {
	if (!Array.isArray(input)) throw new Error("array expected");
}
function astrArr(label, input) {
	if (!isArrayOf(true, input)) throw new Error(`${label}: array of strings expected`);
}
function anumArr(label, input) {
	if (!isArrayOf(false, input)) throw new Error(`${label}: array of numbers expected`);
}
/**
* @__NO_SIDE_EFFECTS__
*/
function chain(...args) {
	const id = (a) => a;
	const wrap = (a, b) => (c) => a(b(c));
	return {
		encode: args.map((x) => x.encode).reduceRight(wrap, id),
		decode: args.map((x) => x.decode).reduce(wrap, id)
	};
}
/**
* Encodes integer radix representation to array of strings using alphabet and back.
* Could also be array of strings.
* @__NO_SIDE_EFFECTS__
*/
function alphabet(letters) {
	const lettersA = typeof letters === "string" ? letters.split("") : letters;
	const len = lettersA.length;
	astrArr("alphabet", lettersA);
	const indexes = new Map(lettersA.map((l, i) => [l, i]));
	return {
		encode: (digits) => {
			aArr(digits);
			return digits.map((i) => {
				if (!Number.isSafeInteger(i) || i < 0 || i >= len) throw new Error(`alphabet.encode: digit index outside alphabet "${i}". Allowed: ${letters}`);
				return lettersA[i];
			});
		},
		decode: (input) => {
			aArr(input);
			return input.map((letter) => {
				astr("alphabet.decode", letter);
				const i = indexes.get(letter);
				if (i === void 0) throw new Error(`Unknown letter: "${letter}". Allowed: ${letters}`);
				return i;
			});
		}
	};
}
/**
* @__NO_SIDE_EFFECTS__
*/
function join(separator = "") {
	astr("join", separator);
	return {
		encode: (from) => {
			astrArr("join.decode", from);
			return from.join(separator);
		},
		decode: (to) => {
			astr("join.decode", to);
			return to.split(separator);
		}
	};
}
/**
* Pad strings array so it has integer number of bits
* @__NO_SIDE_EFFECTS__
*/
function padding$1(bits, chr = "=") {
	anumber$2(bits);
	astr("padding", chr);
	return {
		encode(data) {
			astrArr("padding.encode", data);
			while (data.length * bits % 8) data.push(chr);
			return data;
		},
		decode(input) {
			astrArr("padding.decode", input);
			let end = input.length;
			if (end * bits % 8) throw new Error("padding: invalid, string should have whole number of bytes");
			for (; end > 0 && input[end - 1] === chr; end--) if ((end - 1) * bits % 8 === 0) throw new Error("padding: invalid, string has too much padding");
			return input.slice(0, end);
		}
	};
}
/**
* @__NO_SIDE_EFFECTS__
*/
function normalize$1(fn) {
	afn(fn);
	return {
		encode: (from) => from,
		decode: (to) => fn(to)
	};
}
/**
* Slow: O(n^2) time complexity
*/
function convertRadix(data, from, to) {
	if (from < 2) throw new Error(`convertRadix: invalid from=${from}, base cannot be less than 2`);
	if (to < 2) throw new Error(`convertRadix: invalid to=${to}, base cannot be less than 2`);
	aArr(data);
	if (!data.length) return [];
	let pos = 0;
	const res = [];
	const digits = Array.from(data, (d) => {
		anumber$2(d);
		if (d < 0 || d >= from) throw new Error(`invalid integer: ${d}`);
		return d;
	});
	const dlen = digits.length;
	while (true) {
		let carry = 0;
		let done = true;
		for (let i = pos; i < dlen; i++) {
			const digit = digits[i];
			const fromCarry = from * carry;
			const digitBase = fromCarry + digit;
			if (!Number.isSafeInteger(digitBase) || fromCarry / from !== carry || digitBase - digit !== fromCarry) throw new Error("convertRadix: carry overflow");
			const div = digitBase / to;
			carry = digitBase % to;
			const rounded = Math.floor(div);
			digits[i] = rounded;
			if (!Number.isSafeInteger(rounded) || rounded * to + carry !== digitBase) throw new Error("convertRadix: carry overflow");
			if (!done) continue;
			else if (!rounded) pos = i;
			else done = false;
		}
		res.push(carry);
		if (done) break;
	}
	for (let i = 0; i < data.length - 1 && data[i] === 0; i++) res.push(0);
	return res.reverse();
}
const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
const radix2carry = /* @__NO_SIDE_EFFECTS__ */ (from, to) => from + (to - gcd(from, to));
const powers = /* @__PURE__ */ (() => {
	let res = [];
	for (let i = 0; i < 40; i++) res.push(2 ** i);
	return res;
})();
/**
* Implemented with numbers, because BigInt is 5x slower
*/
function convertRadix2(data, from, to, padding) {
	aArr(data);
	if (from <= 0 || from > 32) throw new Error(`convertRadix2: wrong from=${from}`);
	if (to <= 0 || to > 32) throw new Error(`convertRadix2: wrong to=${to}`);
	if (/* @__PURE__ */ radix2carry(from, to) > 32) throw new Error(`convertRadix2: carry overflow from=${from} to=${to} carryBits=${/* @__PURE__ */ radix2carry(from, to)}`);
	let carry = 0;
	let pos = 0;
	const max = powers[from];
	const mask = powers[to] - 1;
	const res = [];
	for (const n of data) {
		anumber$2(n);
		if (n >= max) throw new Error(`convertRadix2: invalid data word=${n} from=${from}`);
		carry = carry << from | n;
		if (pos + from > 32) throw new Error(`convertRadix2: carry overflow pos=${pos} from=${from}`);
		pos += from;
		for (; pos >= to; pos -= to) res.push((carry >> pos - to & mask) >>> 0);
		const pow = powers[pos];
		if (pow === void 0) throw new Error("invalid carry");
		carry &= pow - 1;
	}
	carry = carry << to - pos & mask;
	if (!padding && pos >= from) throw new Error("Excess padding");
	if (!padding && carry > 0) throw new Error(`Non-zero padding: ${carry}`);
	if (padding && pos > 0) res.push(carry >>> 0);
	return res;
}
/**
* @__NO_SIDE_EFFECTS__
*/
function radix(num) {
	anumber$2(num);
	const _256 = 256;
	return {
		encode: (bytes) => {
			if (!isBytes$2(bytes)) throw new Error("radix.encode input should be Uint8Array");
			return convertRadix(Array.from(bytes), _256, num);
		},
		decode: (digits) => {
			anumArr("radix.decode", digits);
			return Uint8Array.from(convertRadix(digits, num, _256));
		}
	};
}
/**
* If both bases are power of same number (like `2**8 <-> 2**64`),
* there is a linear algorithm. For now we have implementation for power-of-two bases only.
* @__NO_SIDE_EFFECTS__
*/
function radix2(bits, revPadding = false) {
	anumber$2(bits);
	if (bits <= 0 || bits > 32) throw new Error("radix2: bits should be in (0..32]");
	if (/* @__PURE__ */ radix2carry(8, bits) > 32 || /* @__PURE__ */ radix2carry(bits, 8) > 32) throw new Error("radix2: carry overflow");
	return {
		encode: (bytes) => {
			if (!isBytes$2(bytes)) throw new Error("radix2.encode input should be Uint8Array");
			return convertRadix2(Array.from(bytes), 8, bits, !revPadding);
		},
		decode: (digits) => {
			anumArr("radix2.decode", digits);
			return Uint8Array.from(convertRadix2(digits, bits, 8, revPadding));
		}
	};
}
function unsafeWrapper(fn) {
	afn(fn);
	return function(...args) {
		try {
			return fn.apply(null, args);
		} catch (e) {}
	};
}
function checksum$1(len, fn) {
	anumber$2(len);
	afn(fn);
	return {
		encode(data) {
			if (!isBytes$2(data)) throw new Error("checksum.encode: input should be Uint8Array");
			const sum = fn(data).slice(0, len);
			const res = new Uint8Array(data.length + len);
			res.set(data);
			res.set(sum, data.length);
			return res;
		},
		decode(data) {
			if (!isBytes$2(data)) throw new Error("checksum.decode: input should be Uint8Array");
			const payload = data.slice(0, -len);
			const oldChecksum = data.slice(-len);
			const newChecksum = fn(payload).slice(0, len);
			for (let i = 0; i < len; i++) if (newChecksum[i] !== oldChecksum[i]) throw new Error("Invalid checksum");
			return payload;
		}
	};
}
chain(radix2(4), alphabet("0123456789ABCDEF"), join(""));
chain(radix2(5), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), padding$1(5), join(""));
chain(radix2(5), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), join(""));
chain(radix2(5), alphabet("0123456789ABCDEFGHIJKLMNOPQRSTUV"), padding$1(5), join(""));
chain(radix2(5), alphabet("0123456789ABCDEFGHIJKLMNOPQRSTUV"), join(""));
chain(radix2(5), alphabet("0123456789ABCDEFGHJKMNPQRSTVWXYZ"), join(""), normalize$1((s) => s.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1")));
const hasBase64Builtin = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toBase64 === "function" && typeof Uint8Array.fromBase64 === "function")();
hasBase64Builtin || chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), padding$1(6), join(""));
chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), join(""));
hasBase64Builtin || chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), padding$1(6), join(""));
chain(radix2(6), alphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), join(""));
const genBase58 = /* @__NO_SIDE_EFFECTS__ */ (abc) => chain(radix(58), alphabet(abc), join(""));
/**
* base58: base64 without ambigous characters +, /, 0, O, I, l.
* Quadratic (O(n^2)) - so, can't be used on large inputs.
* @example
* ```js
* base58.decode('01abcdef');
* // => '3UhJW'
* ```
*/
const base58 = /* @__PURE__ */ genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz");
/**
* Method, which creates base58check encoder.
* Requires function, calculating sha256.
*/
const createBase58check = (sha256) => chain(checksum$1(4, (data) => sha256(sha256(data))), base58);
const BECH_ALPHABET = chain(alphabet("qpzry9x8gf2tvdw0s3jn54khce6mua7l"), join(""));
const POLYMOD_GENERATORS = [
	996825010,
	642813549,
	513874426,
	0x3d4233dd,
	705979059
];
function bech32Polymod(pre) {
	const b = pre >> 25;
	let chk = (pre & 33554431) << 5;
	for (let i = 0; i < POLYMOD_GENERATORS.length; i++) if ((b >> i & 1) === 1) chk ^= POLYMOD_GENERATORS[i];
	return chk;
}
function bechChecksum(prefix, words, encodingConst = 1) {
	const len = prefix.length;
	let chk = 1;
	for (let i = 0; i < len; i++) {
		const c = prefix.charCodeAt(i);
		if (c < 33 || c > 126) throw new Error(`Invalid prefix (${prefix})`);
		chk = bech32Polymod(chk) ^ c >> 5;
	}
	chk = bech32Polymod(chk);
	for (let i = 0; i < len; i++) chk = bech32Polymod(chk) ^ prefix.charCodeAt(i) & 31;
	for (let v of words) chk = bech32Polymod(chk) ^ v;
	for (let i = 0; i < 6; i++) chk = bech32Polymod(chk);
	chk ^= encodingConst;
	return BECH_ALPHABET.encode(convertRadix2([chk % powers[30]], 30, 5, false));
}
/**
* @__NO_SIDE_EFFECTS__
*/
function genBech32(encoding) {
	const ENCODING_CONST = encoding === "bech32" ? 1 : 734539939;
	const _words = radix2(5);
	const fromWords = _words.decode;
	const toWords = _words.encode;
	const fromWordsUnsafe = unsafeWrapper(fromWords);
	function encode(prefix, words, limit = 90) {
		astr("bech32.encode prefix", prefix);
		if (isBytes$2(words)) words = Array.from(words);
		anumArr("bech32.encode", words);
		const plen = prefix.length;
		if (plen === 0) throw new TypeError(`Invalid prefix length ${plen}`);
		const actualLength = plen + 7 + words.length;
		if (limit !== false && actualLength > limit) throw new TypeError(`Length ${actualLength} exceeds limit ${limit}`);
		const lowered = prefix.toLowerCase();
		const sum = bechChecksum(lowered, words, ENCODING_CONST);
		return `${lowered}1${BECH_ALPHABET.encode(words)}${sum}`;
	}
	function decode(str, limit = 90) {
		astr("bech32.decode input", str);
		const slen = str.length;
		if (slen < 8 || limit !== false && slen > limit) throw new TypeError(`invalid string length: ${slen} (${str}). Expected (8..${limit})`);
		const lowered = str.toLowerCase();
		if (str !== lowered && str !== str.toUpperCase()) throw new Error(`String must be lowercase or uppercase`);
		const sepIndex = lowered.lastIndexOf("1");
		if (sepIndex === 0 || sepIndex === -1) throw new Error(`Letter "1" must be present between prefix and data only`);
		const prefix = lowered.slice(0, sepIndex);
		const data = lowered.slice(sepIndex + 1);
		if (data.length < 6) throw new Error("Data must be at least 6 characters long");
		const words = BECH_ALPHABET.decode(data).slice(0, -6);
		const sum = bechChecksum(prefix, words, ENCODING_CONST);
		if (!data.endsWith(sum)) throw new Error(`Invalid checksum in ${str}: expected "${sum}"`);
		return {
			prefix,
			words
		};
	}
	function decodeToBytes(str) {
		const { prefix, words } = decode(str, false);
		return {
			prefix,
			words,
			bytes: fromWords(words)
		};
	}
	function encodeFromBytes(prefix, bytes) {
		return encode(prefix, toWords(bytes));
	}
	return {
		encode,
		decode,
		encodeFromBytes,
		decodeToBytes,
		decodeUnsafe: unsafeWrapper(decode),
		fromWords,
		fromWordsUnsafe,
		toWords
	};
}
genBech32("bech32");
genBech32("bech32m");
/* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")() || chain(radix2(4), alphabet("0123456789abcdef"), join(""), normalize$1((s) => {
	if (typeof s !== "string" || s.length % 2 !== 0) throw new TypeError(`hex.decode: expected string, got ${typeof s} with length ${s.length}`);
	return s.toLowerCase();
}));
// node_modules/.pnpm/@scure+bip39@1.6.0/node_modules/@scure/bip39/esm/index.js
/**
* Audited & minimal JS implementation of
* [BIP39 mnemonic phrases](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki).
* @module
* @example
```js
import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
const mn = bip39.generateMnemonic(wordlist);
console.log(mn);
const ent = bip39.mnemonicToEntropy(mn, wordlist)
bip39.entropyToMnemonic(ent, wordlist);
bip39.validateMnemonic(mn, wordlist);
await bip39.mnemonicToSeed(mn, 'password');
bip39.mnemonicToSeedSync(mn, 'password');

// Wordlists
import { wordlist as czech } from '@scure/bip39/wordlists/czech';
import { wordlist as english } from '@scure/bip39/wordlists/english';
import { wordlist as french } from '@scure/bip39/wordlists/french';
import { wordlist as italian } from '@scure/bip39/wordlists/italian';
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese';
import { wordlist as korean } from '@scure/bip39/wordlists/korean';
import { wordlist as portuguese } from '@scure/bip39/wordlists/portuguese';
import { wordlist as simplifiedChinese } from '@scure/bip39/wordlists/simplified-chinese';
import { wordlist as spanish } from '@scure/bip39/wordlists/spanish';
import { wordlist as traditionalChinese } from '@scure/bip39/wordlists/traditional-chinese';
```
*/
/*! scure-bip39 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) */
function nfkd(str) {
	if (typeof str !== "string") throw new TypeError("invalid mnemonic type: " + typeof str);
	return str.normalize("NFKD");
}
function normalize(str) {
	const norm = nfkd(str);
	const words = norm.split(" ");
	if (![
		12,
		15,
		18,
		21,
		24
	].includes(words.length)) throw new Error("Invalid mnemonic");
	return {
		nfkd: norm,
		words
	};
}
const psalt = (passphrase) => nfkd("mnemonic" + passphrase);
/**
* Irreversible: Uses KDF to derive 64 bytes of key data from mnemonic + optional password.
* @param mnemonic 12-24 words
* @param passphrase string that will additionally protect the key
* @returns 64 bytes of key data
* @example
* const mnem = 'legal winner thank year wave sausage worth useful legal winner thank yellow';
* mnemonicToSeedSync(mnem, 'password');
* // new Uint8Array([...64 bytes])
*/
function mnemonicToSeedSync(mnemonic, passphrase = "") {
	return pbkdf2$2(sha512$4, normalize(mnemonic).nfkd, psalt(passphrase), {
		c: 2048,
		dkLen: 64
	});
}
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/crypto.js
const crypto$2 = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/utils.js
/**
* Utilities for hex, bytes, CSPRNG.
* @module
*/
/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
/** Checks if something is Uint8Array. Be careful: nodejs Buffer will return true. */
function isBytes$1(a) {
	return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
/** Asserts something is positive integer. */
function anumber$1(n) {
	if (!Number.isSafeInteger(n) || n < 0) throw new Error("positive integer expected, got " + n);
}
/** Asserts something is Uint8Array. */
function abytes$1(b, ...lengths) {
	if (!isBytes$1(b)) throw new Error("Uint8Array expected");
	if (lengths.length > 0 && !lengths.includes(b.length)) throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
/** Asserts something is hash */
function ahash(h) {
	if (typeof h !== "function" || typeof h.create !== "function") throw new Error("Hash should be wrapped by utils.createHasher");
	anumber$1(h.outputLen);
	anumber$1(h.blockLen);
}
/** Asserts a hash instance has not been destroyed / finished */
function aexists$1(instance, checkFinished = true) {
	if (instance.destroyed) throw new Error("Hash instance has been destroyed");
	if (checkFinished && instance.finished) throw new Error("Hash#digest() has already been called");
}
/** Asserts output is properly-sized byte array */
function aoutput$1(out, instance) {
	abytes$1(out);
	const min = instance.outputLen;
	if (out.length < min) throw new Error("digestInto() expects output buffer of length at least " + min);
}
/** Zeroize a byte array. Warning: JS provides no guarantees. */
function clean$1(...arrays) {
	for (let i = 0; i < arrays.length; i++) arrays[i].fill(0);
}
/** Create DataView of an array for easy byte-level manipulation. */
function createView$2(arr) {
	return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
/** The rotate right (circular right shift) operation for uint32 */
function rotr$1(word, shift) {
	return word << 32 - shift | word >>> shift;
}
const hasHexBuiltin = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")();
const hexes$1 = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
/**
* Convert byte array to hex string. Uses built-in function, when available.
* @example bytesToHex(Uint8Array.from([0xca, 0xfe, 0x01, 0x23])) // 'cafe0123'
*/
function bytesToHex$1(bytes) {
	abytes$1(bytes);
	if (hasHexBuiltin) return bytes.toHex();
	let hex = "";
	for (let i = 0; i < bytes.length; i++) hex += hexes$1[bytes[i]];
	return hex;
}
const asciis = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function asciiToBase16(ch) {
	if (ch >= asciis._0 && ch <= asciis._9) return ch - asciis._0;
	if (ch >= asciis.A && ch <= asciis.F) return ch - (asciis.A - 10);
	if (ch >= asciis.a && ch <= asciis.f) return ch - (asciis.a - 10);
}
/**
* Convert hex string to byte array. Uses built-in function, when available.
* @example hexToBytes('cafe0123') // Uint8Array.from([0xca, 0xfe, 0x01, 0x23])
*/
function hexToBytes$1(hex) {
	if (typeof hex !== "string") throw new Error("hex string expected, got " + typeof hex);
	if (hasHexBuiltin) return Uint8Array.fromHex(hex);
	const hl = hex.length;
	const al = hl / 2;
	if (hl % 2) throw new Error("hex string expected, got unpadded hex of length " + hl);
	const array = new Uint8Array(al);
	for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
		const n1 = asciiToBase16(hex.charCodeAt(hi));
		const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
		if (n1 === void 0 || n2 === void 0) {
			const char = hex[hi] + hex[hi + 1];
			throw new Error("hex string expected, got non-hex character \"" + char + "\" at index " + hi);
		}
		array[ai] = n1 * 16 + n2;
	}
	return array;
}
/**
* Converts string to bytes using UTF8 encoding.
* @example utf8ToBytes('abc') // Uint8Array.from([97, 98, 99])
*/
function utf8ToBytes$3(str) {
	if (typeof str !== "string") throw new Error("string expected");
	return new Uint8Array(new TextEncoder().encode(str));
}
/**
* Normalizes (non-hex) string or Uint8Array to Uint8Array.
* Warning: when Uint8Array is passed, it would NOT get copied.
* Keep in mind for future mutable operations.
*/
function toBytes$2(data) {
	if (typeof data === "string") data = utf8ToBytes$3(data);
	abytes$1(data);
	return data;
}
/** Copies several Uint8Arrays into one. */
function concatBytes$2(...arrays) {
	let sum = 0;
	for (let i = 0; i < arrays.length; i++) {
		const a = arrays[i];
		abytes$1(a);
		sum += a.length;
	}
	const res = new Uint8Array(sum);
	for (let i = 0, pad = 0; i < arrays.length; i++) {
		const a = arrays[i];
		res.set(a, pad);
		pad += a.length;
	}
	return res;
}
/** For runtime check if class implements interface */
var Hash$1 = class {};
/** Wraps hash function, creating an interface on top of it */
function createHasher(hashCons) {
	const hashC = (msg) => hashCons().update(toBytes$2(msg)).digest();
	const tmp = hashCons();
	hashC.outputLen = tmp.outputLen;
	hashC.blockLen = tmp.blockLen;
	hashC.create = () => hashCons();
	return hashC;
}
/** Cryptographically secure PRNG. Uses internal OS-level `crypto.getRandomValues`. */
function randomBytes$3(bytesLength = 32) {
	if (crypto$2 && typeof crypto$2.getRandomValues === "function") return crypto$2.getRandomValues(new Uint8Array(bytesLength));
	if (crypto$2 && typeof crypto$2.randomBytes === "function") return Uint8Array.from(crypto$2.randomBytes(bytesLength));
	throw new Error("crypto.getRandomValues must be defined");
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/utils.js
/**
* Hex, bytes and number utilities.
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$10 = /* @__PURE__ */ BigInt(0);
const _1n$11 = /* @__PURE__ */ BigInt(1);
function _abool2(value, title = "") {
	if (typeof value !== "boolean") {
		const prefix = title && `"${title}"`;
		throw new Error(prefix + "expected boolean, got type=" + typeof value);
	}
	return value;
}
/** Asserts something is Uint8Array. */
function _abytes2(value, length, title = "") {
	const bytes = isBytes$1(value);
	const len = value?.length;
	const needsLen = length !== void 0;
	if (!bytes || needsLen && len !== length) {
		const prefix = title && `"${title}" `;
		const ofLen = needsLen ? ` of length ${length}` : "";
		const got = bytes ? `length=${len}` : `type=${typeof value}`;
		throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
	}
	return value;
}
function numberToHexUnpadded$1(num) {
	const hex = num.toString(16);
	return hex.length & 1 ? "0" + hex : hex;
}
function hexToNumber$1(hex) {
	if (typeof hex !== "string") throw new Error("hex string expected, got " + typeof hex);
	return hex === "" ? _0n$10 : BigInt("0x" + hex);
}
function bytesToNumberBE$1(bytes) {
	return hexToNumber$1(bytesToHex$1(bytes));
}
function bytesToNumberLE$1(bytes) {
	abytes$1(bytes);
	return hexToNumber$1(bytesToHex$1(Uint8Array.from(bytes).reverse()));
}
function numberToBytesBE$1(n, len) {
	return hexToBytes$1(n.toString(16).padStart(len * 2, "0"));
}
function numberToBytesLE$1(n, len) {
	return numberToBytesBE$1(n, len).reverse();
}
/**
* Takes hex string or Uint8Array, converts to Uint8Array.
* Validates output length.
* Will throw error for other types.
* @param title descriptive title for an error e.g. 'secret key'
* @param hex hex string or Uint8Array
* @param expectedLength optional, will compare to result array's length
* @returns
*/
function ensureBytes$1(title, hex, expectedLength) {
	let res;
	if (typeof hex === "string") try {
		res = hexToBytes$1(hex);
	} catch (e) {
		throw new Error(title + " must be hex string or Uint8Array, cause: " + e);
	}
	else if (isBytes$1(hex)) res = Uint8Array.from(hex);
	else throw new Error(title + " must be hex string or Uint8Array");
	const len = res.length;
	if (typeof expectedLength === "number" && len !== expectedLength) throw new Error(title + " of length " + expectedLength + " expected, got " + len);
	return res;
}
function equalBytes$2(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
	return diff === 0;
}
/**
* Copies Uint8Array. We can't use u8a.slice(), because u8a can be Buffer,
* and Buffer#slice creates mutable copy. Never use Buffers!
*/
function copyBytes$1(bytes) {
	return Uint8Array.from(bytes);
}
/**
* @example utf8ToBytes('abc') // new Uint8Array([97, 98, 99])
*/
/**
* Converts bytes to string using UTF8 encoding.
* @example bytesToUtf8(Uint8Array.from([97, 98, 99])) // 'abc'
*/
const isPosBig = (n) => typeof n === "bigint" && _0n$10 <= n;
function inRange(n, min, max) {
	return isPosBig(n) && isPosBig(min) && isPosBig(max) && min <= n && n < max;
}
/**
* Asserts min <= n < max. NOTE: It's < max and not <= max.
* @example
* aInRange('x', x, 1n, 256n); // would assume x is in (1n..255n)
*/
function aInRange(title, n, min, max) {
	if (!inRange(n, min, max)) throw new Error("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
}
/**
* Calculates amount of bits in a bigint.
* Same as `n.toString(2).length`
* TODO: merge with nLength in modular
*/
function bitLen$1(n) {
	let len = 0;
	for (; n > _0n$10; n >>= _1n$11, len += 1);
	return len;
}
/**
* Calculate mask for N bits. Not using ** operator with bigints because of old engines.
* Same as BigInt(`0b${Array(i).fill('1').join('')}`)
*/
const bitMask$1 = (n) => (_1n$11 << BigInt(n)) - _1n$11;
/**
* Minimal HMAC-DRBG from NIST 800-90 for RFC6979 sigs.
* @returns function that will call DRBG until 2nd arg returns something meaningful
* @example
*   const drbg = createHmacDRBG<Key>(32, 32, hmac);
*   drbg(seed, bytesToKey); // bytesToKey must return Key or undefined
*/
function createHmacDrbg$1(hashLen, qByteLen, hmacFn) {
	if (typeof hashLen !== "number" || hashLen < 2) throw new Error("hashLen must be a number");
	if (typeof qByteLen !== "number" || qByteLen < 2) throw new Error("qByteLen must be a number");
	if (typeof hmacFn !== "function") throw new Error("hmacFn must be a function");
	const u8n = (len) => new Uint8Array(len);
	const u8of = (byte) => Uint8Array.of(byte);
	let v = u8n(hashLen);
	let k = u8n(hashLen);
	let i = 0;
	const reset = () => {
		v.fill(1);
		k.fill(0);
		i = 0;
	};
	const h = (...b) => hmacFn(k, v, ...b);
	const reseed = (seed = u8n(0)) => {
		k = h(u8of(0), seed);
		v = h();
		if (seed.length === 0) return;
		k = h(u8of(1), seed);
		v = h();
	};
	const gen = () => {
		if (i++ >= 1e3) throw new Error("drbg: tried 1000 values");
		let len = 0;
		const out = [];
		while (len < qByteLen) {
			v = h();
			const sl = v.slice();
			out.push(sl);
			len += v.length;
		}
		return concatBytes$2(...out);
	};
	const genUntil = (seed, pred) => {
		reset();
		reseed(seed);
		let res = void 0;
		while (!(res = pred(gen()))) reseed();
		reset();
		return res;
	};
	return genUntil;
}
function _validateObject(object, fields, optFields = {}) {
	if (!object || typeof object !== "object") throw new Error("expected valid options object");
	function checkField(fieldName, expectedType, isOpt) {
		const val = object[fieldName];
		if (isOpt && val === void 0) return;
		const current = typeof val;
		if (current !== expectedType || val === null) throw new Error(`param "${fieldName}" is invalid: expected ${expectedType}, got ${current}`);
	}
	Object.entries(fields).forEach(([k, v]) => checkField(k, v, false));
	Object.entries(optFields).forEach(([k, v]) => checkField(k, v, true));
}
/**
* throws not implemented error
*/
const notImplemented = () => {
	throw new Error("not implemented");
};
/**
* Memoizes (caches) computation result.
* Uses WeakMap: the value is going auto-cleaned by GC after last reference is removed.
*/
function memoized(fn) {
	const map = /* @__PURE__ */ new WeakMap();
	return (arg, ...args) => {
		const val = map.get(arg);
		if (val !== void 0) return val;
		const computed = fn(arg, ...args);
		map.set(arg, computed);
		return computed;
	};
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/abstract/modular.js
/**
* Utils for modular division and fields.
* Field over 11 is a finite (Galois) field is integer number operations `mod 11`.
* There is no division: it is replaced by modular multiplicative inverse.
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$9 = BigInt(0);
const _1n$10 = BigInt(1);
const _2n$8 = /* @__PURE__ */ BigInt(2);
const _3n$3 = /* @__PURE__ */ BigInt(3);
const _4n$2 = /* @__PURE__ */ BigInt(4);
const _5n$2 = /* @__PURE__ */ BigInt(5);
const _7n$1 = /* @__PURE__ */ BigInt(7);
const _8n$3 = /* @__PURE__ */ BigInt(8);
const _9n = /* @__PURE__ */ BigInt(9);
const _16n$1 = /* @__PURE__ */ BigInt(16);
function mod$1(a, b) {
	const result = a % b;
	return result >= _0n$9 ? result : b + result;
}
/** Does `x^(2^power)` mod p. `pow2(30, 4)` == `30^(2^4)` */
function pow2$1(x, power, modulo) {
	let res = x;
	while (power-- > _0n$9) {
		res *= res;
		res %= modulo;
	}
	return res;
}
/**
* Inverses number over modulo.
* Implemented using [Euclidean GCD](https://brilliant.org/wiki/extended-euclidean-algorithm/).
*/
function invert$1(number, modulo) {
	if (number === _0n$9) throw new Error("invert: expected non-zero number");
	if (modulo <= _0n$9) throw new Error("invert: expected positive modulus, got " + modulo);
	let a = mod$1(number, modulo);
	let b = modulo;
	let x = _0n$9, y = _1n$10, u = _1n$10, v = _0n$9;
	while (a !== _0n$9) {
		const q = b / a;
		const r = b % a;
		const m = x - u * q;
		const n = y - v * q;
		b = a, a = r, x = u, y = v, u = m, v = n;
	}
	if (b !== _1n$10) throw new Error("invert: does not exist");
	return mod$1(x, modulo);
}
function assertIsSquare(Fp, root, n) {
	if (!Fp.eql(Fp.sqr(root), n)) throw new Error("Cannot find square root");
}
function sqrt3mod4(Fp, n) {
	const p1div4 = (Fp.ORDER + _1n$10) / _4n$2;
	const root = Fp.pow(n, p1div4);
	assertIsSquare(Fp, root, n);
	return root;
}
function sqrt5mod8(Fp, n) {
	const p5div8 = (Fp.ORDER - _5n$2) / _8n$3;
	const n2 = Fp.mul(n, _2n$8);
	const v = Fp.pow(n2, p5div8);
	const nv = Fp.mul(n, v);
	const i = Fp.mul(Fp.mul(nv, _2n$8), v);
	const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
	assertIsSquare(Fp, root, n);
	return root;
}
function sqrt9mod16(P) {
	const Fp_ = Field$1(P);
	const tn = tonelliShanks$1(P);
	const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
	const c2 = tn(Fp_, c1);
	const c3 = tn(Fp_, Fp_.neg(c1));
	const c4 = (P + _7n$1) / _16n$1;
	return (Fp, n) => {
		let tv1 = Fp.pow(n, c4);
		let tv2 = Fp.mul(tv1, c1);
		const tv3 = Fp.mul(tv1, c2);
		const tv4 = Fp.mul(tv1, c3);
		const e1 = Fp.eql(Fp.sqr(tv2), n);
		const e2 = Fp.eql(Fp.sqr(tv3), n);
		tv1 = Fp.cmov(tv1, tv2, e1);
		tv2 = Fp.cmov(tv4, tv3, e2);
		const e3 = Fp.eql(Fp.sqr(tv2), n);
		const root = Fp.cmov(tv1, tv2, e3);
		assertIsSquare(Fp, root, n);
		return root;
	};
}
/**
* Tonelli-Shanks square root search algorithm.
* 1. https://eprint.iacr.org/2012/685.pdf (page 12)
* 2. Square Roots from 1; 24, 51, 10 to Dan Shanks
* @param P field order
* @returns function that takes field Fp (created from P) and number n
*/
function tonelliShanks$1(P) {
	if (P < _3n$3) throw new Error("sqrt is not defined for small field");
	let Q = P - _1n$10;
	let S = 0;
	while (Q % _2n$8 === _0n$9) {
		Q /= _2n$8;
		S++;
	}
	let Z = _2n$8;
	const _Fp = Field$1(P);
	while (FpLegendre(_Fp, Z) === 1) if (Z++ > 1e3) throw new Error("Cannot find square root: probably non-prime P");
	if (S === 1) return sqrt3mod4;
	let cc = _Fp.pow(Z, Q);
	const Q1div2 = (Q + _1n$10) / _2n$8;
	return function tonelliSlow(Fp, n) {
		if (Fp.is0(n)) return n;
		if (FpLegendre(Fp, n) !== 1) throw new Error("Cannot find square root");
		let M = S;
		let c = Fp.mul(Fp.ONE, cc);
		let t = Fp.pow(n, Q);
		let R = Fp.pow(n, Q1div2);
		while (!Fp.eql(t, Fp.ONE)) {
			if (Fp.is0(t)) return Fp.ZERO;
			let i = 1;
			let t_tmp = Fp.sqr(t);
			while (!Fp.eql(t_tmp, Fp.ONE)) {
				i++;
				t_tmp = Fp.sqr(t_tmp);
				if (i === M) throw new Error("Cannot find square root");
			}
			const exponent = _1n$10 << BigInt(M - i - 1);
			const b = Fp.pow(c, exponent);
			M = i;
			c = Fp.sqr(b);
			t = Fp.mul(t, c);
			R = Fp.mul(R, b);
		}
		return R;
	};
}
/**
* Square root for a finite field. Will try optimized versions first:
*
* 1. P ≡ 3 (mod 4)
* 2. P ≡ 5 (mod 8)
* 3. P ≡ 9 (mod 16)
* 4. Tonelli-Shanks algorithm
*
* Different algorithms can give different roots, it is up to user to decide which one they want.
* For example there is FpSqrtOdd/FpSqrtEven to choice root based on oddness (used for hash-to-curve).
*/
function FpSqrt$1(P) {
	if (P % _4n$2 === _3n$3) return sqrt3mod4;
	if (P % _8n$3 === _5n$2) return sqrt5mod8;
	if (P % _16n$1 === _9n) return sqrt9mod16(P);
	return tonelliShanks$1(P);
}
const isNegativeLE = (num, modulo) => (mod$1(num, modulo) & _1n$10) === _1n$10;
const FIELD_FIELDS$1 = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function validateField$1(field) {
	_validateObject(field, FIELD_FIELDS$1.reduce((map, val) => {
		map[val] = "function";
		return map;
	}, {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "number",
		BITS: "number"
	}));
	return field;
}
/**
* Same as `pow` but for Fp: non-constant-time.
* Unsafe in some contexts: uses ladder, so can expose bigint bits.
*/
function FpPow$1(Fp, num, power) {
	if (power < _0n$9) throw new Error("invalid exponent, negatives unsupported");
	if (power === _0n$9) return Fp.ONE;
	if (power === _1n$10) return num;
	let p = Fp.ONE;
	let d = num;
	while (power > _0n$9) {
		if (power & _1n$10) p = Fp.mul(p, d);
		d = Fp.sqr(d);
		power >>= _1n$10;
	}
	return p;
}
/**
* Efficiently invert an array of Field elements.
* Exception-free. Will return `undefined` for 0 elements.
* @param passZero map 0 to 0 (instead of undefined)
*/
function FpInvertBatch$1(Fp, nums, passZero = false) {
	const inverted = new Array(nums.length).fill(passZero ? Fp.ZERO : void 0);
	const multipliedAcc = nums.reduce((acc, num, i) => {
		if (Fp.is0(num)) return acc;
		inverted[i] = acc;
		return Fp.mul(acc, num);
	}, Fp.ONE);
	const invertedAcc = Fp.inv(multipliedAcc);
	nums.reduceRight((acc, num, i) => {
		if (Fp.is0(num)) return acc;
		inverted[i] = Fp.mul(acc, inverted[i]);
		return Fp.mul(acc, num);
	}, invertedAcc);
	return inverted;
}
/**
* Legendre symbol.
* Legendre constant is used to calculate Legendre symbol (a | p)
* which denotes the value of a^((p-1)/2) (mod p).
*
* * (a | p) ≡ 1    if a is a square (mod p), quadratic residue
* * (a | p) ≡ -1   if a is not a square (mod p), quadratic non residue
* * (a | p) ≡ 0    if a ≡ 0 (mod p)
*/
function FpLegendre(Fp, n) {
	const p1mod2 = (Fp.ORDER - _1n$10) / _2n$8;
	const powered = Fp.pow(n, p1mod2);
	const yes = Fp.eql(powered, Fp.ONE);
	const zero = Fp.eql(powered, Fp.ZERO);
	const no = Fp.eql(powered, Fp.neg(Fp.ONE));
	if (!yes && !zero && !no) throw new Error("invalid Legendre symbol result");
	return yes ? 1 : zero ? 0 : -1;
}
function nLength$1(n, nBitLength) {
	if (nBitLength !== void 0) anumber$1(nBitLength);
	const _nBitLength = nBitLength !== void 0 ? nBitLength : n.toString(2).length;
	return {
		nBitLength: _nBitLength,
		nByteLength: Math.ceil(_nBitLength / 8)
	};
}
/**
* Creates a finite field. Major performance optimizations:
* * 1. Denormalized operations like mulN instead of mul.
* * 2. Identical object shape: never add or remove keys.
* * 3. `Object.freeze`.
* Fragile: always run a benchmark on a change.
* Security note: operations don't check 'isValid' for all elements for performance reasons,
* it is caller responsibility to check this.
* This is low-level code, please make sure you know what you're doing.
*
* Note about field properties:
* * CHARACTERISTIC p = prime number, number of elements in main subgroup.
* * ORDER q = similar to cofactor in curves, may be composite `q = p^m`.
*
* @param ORDER field order, probably prime, or could be composite
* @param bitLen how many bits the field consumes
* @param isLE (default: false) if encoding / decoding should be in little-endian
* @param redef optional faster redefinitions of sqrt and other methods
*/
function Field$1(ORDER, bitLenOrOpts, isLE = false, opts = {}) {
	if (ORDER <= _0n$9) throw new Error("invalid field: expected ORDER > 0, got " + ORDER);
	let _nbitLength = void 0;
	let _sqrt = void 0;
	let modFromBytes = false;
	let allowedLengths = void 0;
	if (typeof bitLenOrOpts === "object" && bitLenOrOpts != null) {
		if (opts.sqrt || isLE) throw new Error("cannot specify opts in two arguments");
		const _opts = bitLenOrOpts;
		if (_opts.BITS) _nbitLength = _opts.BITS;
		if (_opts.sqrt) _sqrt = _opts.sqrt;
		if (typeof _opts.isLE === "boolean") isLE = _opts.isLE;
		if (typeof _opts.modFromBytes === "boolean") modFromBytes = _opts.modFromBytes;
		allowedLengths = _opts.allowedLengths;
	} else {
		if (typeof bitLenOrOpts === "number") _nbitLength = bitLenOrOpts;
		if (opts.sqrt) _sqrt = opts.sqrt;
	}
	const { nBitLength: BITS, nByteLength: BYTES } = nLength$1(ORDER, _nbitLength);
	if (BYTES > 2048) throw new Error("invalid field: expected ORDER of <= 2048 bytes");
	let sqrtP;
	const f = Object.freeze({
		ORDER,
		isLE,
		BITS,
		BYTES,
		MASK: bitMask$1(BITS),
		ZERO: _0n$9,
		ONE: _1n$10,
		allowedLengths,
		create: (num) => mod$1(num, ORDER),
		isValid: (num) => {
			if (typeof num !== "bigint") throw new Error("invalid field element: expected bigint, got " + typeof num);
			return _0n$9 <= num && num < ORDER;
		},
		is0: (num) => num === _0n$9,
		isValidNot0: (num) => !f.is0(num) && f.isValid(num),
		isOdd: (num) => (num & _1n$10) === _1n$10,
		neg: (num) => mod$1(-num, ORDER),
		eql: (lhs, rhs) => lhs === rhs,
		sqr: (num) => mod$1(num * num, ORDER),
		add: (lhs, rhs) => mod$1(lhs + rhs, ORDER),
		sub: (lhs, rhs) => mod$1(lhs - rhs, ORDER),
		mul: (lhs, rhs) => mod$1(lhs * rhs, ORDER),
		pow: (num, power) => FpPow$1(f, num, power),
		div: (lhs, rhs) => mod$1(lhs * invert$1(rhs, ORDER), ORDER),
		sqrN: (num) => num * num,
		addN: (lhs, rhs) => lhs + rhs,
		subN: (lhs, rhs) => lhs - rhs,
		mulN: (lhs, rhs) => lhs * rhs,
		inv: (num) => invert$1(num, ORDER),
		sqrt: _sqrt || ((n) => {
			if (!sqrtP) sqrtP = FpSqrt$1(ORDER);
			return sqrtP(f, n);
		}),
		toBytes: (num) => isLE ? numberToBytesLE$1(num, BYTES) : numberToBytesBE$1(num, BYTES),
		fromBytes: (bytes, skipValidation = true) => {
			if (allowedLengths) {
				if (!allowedLengths.includes(bytes.length) || bytes.length > BYTES) throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
				const padded = new Uint8Array(BYTES);
				padded.set(bytes, isLE ? 0 : padded.length - bytes.length);
				bytes = padded;
			}
			if (bytes.length !== BYTES) throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
			let scalar = isLE ? bytesToNumberLE$1(bytes) : bytesToNumberBE$1(bytes);
			if (modFromBytes) scalar = mod$1(scalar, ORDER);
			if (!skipValidation) {
				if (!f.isValid(scalar)) throw new Error("invalid field element: outside of range 0..ORDER");
			}
			return scalar;
		},
		invertBatch: (lst) => FpInvertBatch$1(f, lst),
		cmov: (a, b, c) => c ? b : a
	});
	return Object.freeze(f);
}
/**
* Returns total number of bytes consumed by the field element.
* For example, 32 bytes for usual 256-bit weierstrass curve.
* @param fieldOrder number of field elements, usually CURVE.n
* @returns byte length of field
*/
function getFieldBytesLength$1(fieldOrder) {
	if (typeof fieldOrder !== "bigint") throw new Error("field order must be bigint");
	const bitLength = fieldOrder.toString(2).length;
	return Math.ceil(bitLength / 8);
}
/**
* Returns minimal amount of bytes that can be safely reduced
* by field order.
* Should be 2^-128 for 128-bit curve such as P256.
* @param fieldOrder number of field elements, usually CURVE.n
* @returns byte length of target hash
*/
function getMinHashLength$1(fieldOrder) {
	const length = getFieldBytesLength$1(fieldOrder);
	return length + Math.ceil(length / 2);
}
/**
* "Constant-time" private key generation utility.
* Can take (n + n/2) or more bytes of uniform input e.g. from CSPRNG or KDF
* and convert them into private scalar, with the modulo bias being negligible.
* Needs at least 48 bytes of input for 32-byte private key.
* https://research.kudelskisecurity.com/2020/07/28/the-definitive-guide-to-modulo-bias-and-how-to-avoid-it/
* FIPS 186-5, A.2 https://csrc.nist.gov/publications/detail/fips/186/5/final
* RFC 9380, https://www.rfc-editor.org/rfc/rfc9380#section-5
* @param hash hash output from SHA3 or a similar function
* @param groupOrder size of subgroup - (e.g. secp256k1.CURVE.n)
* @param isLE interpret hash bytes as LE num
* @returns valid private scalar
*/
function mapHashToField$1(key, fieldOrder, isLE = false) {
	const len = key.length;
	const fieldLen = getFieldBytesLength$1(fieldOrder);
	const minLen = getMinHashLength$1(fieldOrder);
	if (len < 16 || len < minLen || len > 1024) throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
	const reduced = mod$1(isLE ? bytesToNumberLE$1(key) : bytesToNumberBE$1(key), fieldOrder - _1n$10) + _1n$10;
	return isLE ? numberToBytesLE$1(reduced, fieldLen) : numberToBytesBE$1(reduced, fieldLen);
}
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/_md.js
/**
* Internal Merkle-Damgard hash utils.
* @module
*/
/** Polyfill for Safari 14. https://caniuse.com/mdn-javascript_builtins_dataview_setbiguint64 */
function setBigUint64$2(view, byteOffset, value, isLE) {
	if (typeof view.setBigUint64 === "function") return view.setBigUint64(byteOffset, value, isLE);
	const _32n = BigInt(32);
	const _u32_max = BigInt(0xffffffff);
	const wh = Number(value >> _32n & _u32_max);
	const wl = Number(value & _u32_max);
	const h = isLE ? 4 : 0;
	const l = isLE ? 0 : 4;
	view.setUint32(byteOffset + h, wh, isLE);
	view.setUint32(byteOffset + l, wl, isLE);
}
/** Choice: a ? b : c */
function Chi$1(a, b, c) {
	return a & b ^ ~a & c;
}
/** Majority function, true if any two inputs is true. */
function Maj$1(a, b, c) {
	return a & b ^ a & c ^ b & c;
}
/**
* Merkle-Damgard hash construction base class.
* Could be used to create MD5, RIPEMD, SHA1, SHA2.
*/
var HashMD = class extends Hash$1 {
	constructor(blockLen, outputLen, padOffset, isLE) {
		super();
		this.finished = false;
		this.length = 0;
		this.pos = 0;
		this.destroyed = false;
		this.blockLen = blockLen;
		this.outputLen = outputLen;
		this.padOffset = padOffset;
		this.isLE = isLE;
		this.buffer = new Uint8Array(blockLen);
		this.view = createView$2(this.buffer);
	}
	update(data) {
		aexists$1(this);
		data = toBytes$2(data);
		abytes$1(data);
		const { view, buffer, blockLen } = this;
		const len = data.length;
		for (let pos = 0; pos < len;) {
			const take = Math.min(blockLen - this.pos, len - pos);
			if (take === blockLen) {
				const dataView = createView$2(data);
				for (; blockLen <= len - pos; pos += blockLen) this.process(dataView, pos);
				continue;
			}
			buffer.set(data.subarray(pos, pos + take), this.pos);
			this.pos += take;
			pos += take;
			if (this.pos === blockLen) {
				this.process(view, 0);
				this.pos = 0;
			}
		}
		this.length += data.length;
		this.roundClean();
		return this;
	}
	digestInto(out) {
		aexists$1(this);
		aoutput$1(out, this);
		this.finished = true;
		const { buffer, view, blockLen, isLE } = this;
		let { pos } = this;
		buffer[pos++] = 128;
		clean$1(this.buffer.subarray(pos));
		if (this.padOffset > blockLen - pos) {
			this.process(view, 0);
			pos = 0;
		}
		for (let i = pos; i < blockLen; i++) buffer[i] = 0;
		setBigUint64$2(view, blockLen - 8, BigInt(this.length * 8), isLE);
		this.process(view, 0);
		const oview = createView$2(out);
		const len = this.outputLen;
		if (len % 4) throw new Error("_sha2: outputLen should be aligned to 32bit");
		const outLen = len / 4;
		const state = this.get();
		if (outLen > state.length) throw new Error("_sha2: outputLen bigger than state");
		for (let i = 0; i < outLen; i++) oview.setUint32(4 * i, state[i], isLE);
	}
	digest() {
		const { buffer, outputLen } = this;
		this.digestInto(buffer);
		const res = buffer.slice(0, outputLen);
		this.destroy();
		return res;
	}
	_cloneInto(to) {
		to || (to = new this.constructor());
		to.set(...this.get());
		const { blockLen, buffer, length, finished, destroyed, pos } = this;
		to.destroyed = destroyed;
		to.finished = finished;
		to.length = length;
		to.pos = pos;
		if (length % blockLen) to.buffer.set(buffer);
		return to;
	}
	clone() {
		return this._cloneInto();
	}
};
/**
* Initial SHA-2 state: fractional parts of square roots of first 16 primes 2..53.
* Check out `test/misc/sha2-gen-iv.js` for recomputation guide.
*/
/** Initial SHA256 state. Bits 0..32 of frac part of sqrt of primes 2..19 */
const SHA256_IV = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]);
/** Initial SHA512 state. Bits 0..64 of frac part of sqrt of primes 2..19 */
const SHA512_IV = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xf3bcc908,
	0xbb67ae85,
	0x84caa73b,
	0x3c6ef372,
	0xfe94f82b,
	0xa54ff53a,
	0x5f1d36f1,
	0x510e527f,
	0xade682d1,
	0x9b05688c,
	725511199,
	528734635,
	0xfb41bd6b,
	0x5be0cd19,
	327033209
]);
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/_u64.js
/**
* Internal helpers for u64. BigUint64Array is too slow as per 2025, so we implement it using Uint32Array.
* @todo re-check https://issues.chromium.org/issues/42212588
* @module
*/
const U32_MASK64$1 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
const _32n$1 = /* @__PURE__ */ BigInt(32);
function fromBig$1(n, le = false) {
	if (le) return {
		h: Number(n & U32_MASK64$1),
		l: Number(n >> _32n$1 & U32_MASK64$1)
	};
	return {
		h: Number(n >> _32n$1 & U32_MASK64$1) | 0,
		l: Number(n & U32_MASK64$1) | 0
	};
}
function split$1(lst, le = false) {
	const len = lst.length;
	let Ah = new Uint32Array(len);
	let Al = new Uint32Array(len);
	for (let i = 0; i < len; i++) {
		const { h, l } = fromBig$1(lst[i], le);
		[Ah[i], Al[i]] = [h, l];
	}
	return [Ah, Al];
}
const shrSH$1 = (h, _l, s) => h >>> s;
const shrSL$1 = (h, l, s) => h << 32 - s | l >>> s;
const rotrSH$1 = (h, l, s) => h >>> s | l << 32 - s;
const rotrSL$1 = (h, l, s) => h << 32 - s | l >>> s;
const rotrBH$1 = (h, l, s) => h << 64 - s | l >>> s - 32;
const rotrBL$1 = (h, l, s) => h >>> s - 32 | l << 64 - s;
function add$1(Ah, Al, Bh, Bl) {
	const l = (Al >>> 0) + (Bl >>> 0);
	return {
		h: Ah + Bh + (l / 2 ** 32 | 0) | 0,
		l: l | 0
	};
}
const add3L$1 = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
const add3H$1 = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
const add4L$1 = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
const add4H$1 = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
const add5L$1 = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
const add5H$1 = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/sha2.js
/**
* SHA2 hash function. A.k.a. sha256, sha384, sha512, sha512_224, sha512_256.
* SHA256 is the fastest hash implementable in JS, even faster than Blake3.
* Check out [RFC 4634](https://datatracker.ietf.org/doc/html/rfc4634) and
* [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf).
* @module
*/
/**
* Round constants:
* First 32 bits of fractional parts of the cube roots of the first 64 primes 2..311)
*/
const SHA256_K$1 = /* @__PURE__ */ Uint32Array.from([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]);
/** Reusable temporary buffer. "W" comes straight from spec. */
const SHA256_W$1 = /* @__PURE__ */ new Uint32Array(64);
var SHA256$1 = class extends HashMD {
	constructor(outputLen = 32) {
		super(64, outputLen, 8, false);
		this.A = SHA256_IV[0] | 0;
		this.B = SHA256_IV[1] | 0;
		this.C = SHA256_IV[2] | 0;
		this.D = SHA256_IV[3] | 0;
		this.E = SHA256_IV[4] | 0;
		this.F = SHA256_IV[5] | 0;
		this.G = SHA256_IV[6] | 0;
		this.H = SHA256_IV[7] | 0;
	}
	get() {
		const { A, B, C, D, E, F, G, H } = this;
		return [
			A,
			B,
			C,
			D,
			E,
			F,
			G,
			H
		];
	}
	set(A, B, C, D, E, F, G, H) {
		this.A = A | 0;
		this.B = B | 0;
		this.C = C | 0;
		this.D = D | 0;
		this.E = E | 0;
		this.F = F | 0;
		this.G = G | 0;
		this.H = H | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) SHA256_W$1[i] = view.getUint32(offset, false);
		for (let i = 16; i < 64; i++) {
			const W15 = SHA256_W$1[i - 15];
			const W2 = SHA256_W$1[i - 2];
			const s0 = rotr$1(W15, 7) ^ rotr$1(W15, 18) ^ W15 >>> 3;
			const s1 = rotr$1(W2, 17) ^ rotr$1(W2, 19) ^ W2 >>> 10;
			SHA256_W$1[i] = s1 + SHA256_W$1[i - 7] + s0 + SHA256_W$1[i - 16] | 0;
		}
		let { A, B, C, D, E, F, G, H } = this;
		for (let i = 0; i < 64; i++) {
			const sigma1 = rotr$1(E, 6) ^ rotr$1(E, 11) ^ rotr$1(E, 25);
			const T1 = H + sigma1 + Chi$1(E, F, G) + SHA256_K$1[i] + SHA256_W$1[i] | 0;
			const T2 = (rotr$1(A, 2) ^ rotr$1(A, 13) ^ rotr$1(A, 22)) + Maj$1(A, B, C) | 0;
			H = G;
			G = F;
			F = E;
			E = D + T1 | 0;
			D = C;
			C = B;
			B = A;
			A = T1 + T2 | 0;
		}
		A = A + this.A | 0;
		B = B + this.B | 0;
		C = C + this.C | 0;
		D = D + this.D | 0;
		E = E + this.E | 0;
		F = F + this.F | 0;
		G = G + this.G | 0;
		H = H + this.H | 0;
		this.set(A, B, C, D, E, F, G, H);
	}
	roundClean() {
		clean$1(SHA256_W$1);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0);
		clean$1(this.buffer);
	}
};
const K512 = /* @__PURE__ */ (() => split$1([
	"0x428a2f98d728ae22",
	"0x7137449123ef65cd",
	"0xb5c0fbcfec4d3b2f",
	"0xe9b5dba58189dbbc",
	"0x3956c25bf348b538",
	"0x59f111f1b605d019",
	"0x923f82a4af194f9b",
	"0xab1c5ed5da6d8118",
	"0xd807aa98a3030242",
	"0x12835b0145706fbe",
	"0x243185be4ee4b28c",
	"0x550c7dc3d5ffb4e2",
	"0x72be5d74f27b896f",
	"0x80deb1fe3b1696b1",
	"0x9bdc06a725c71235",
	"0xc19bf174cf692694",
	"0xe49b69c19ef14ad2",
	"0xefbe4786384f25e3",
	"0x0fc19dc68b8cd5b5",
	"0x240ca1cc77ac9c65",
	"0x2de92c6f592b0275",
	"0x4a7484aa6ea6e483",
	"0x5cb0a9dcbd41fbd4",
	"0x76f988da831153b5",
	"0x983e5152ee66dfab",
	"0xa831c66d2db43210",
	"0xb00327c898fb213f",
	"0xbf597fc7beef0ee4",
	"0xc6e00bf33da88fc2",
	"0xd5a79147930aa725",
	"0x06ca6351e003826f",
	"0x142929670a0e6e70",
	"0x27b70a8546d22ffc",
	"0x2e1b21385c26c926",
	"0x4d2c6dfc5ac42aed",
	"0x53380d139d95b3df",
	"0x650a73548baf63de",
	"0x766a0abb3c77b2a8",
	"0x81c2c92e47edaee6",
	"0x92722c851482353b",
	"0xa2bfe8a14cf10364",
	"0xa81a664bbc423001",
	"0xc24b8b70d0f89791",
	"0xc76c51a30654be30",
	"0xd192e819d6ef5218",
	"0xd69906245565a910",
	"0xf40e35855771202a",
	"0x106aa07032bbd1b8",
	"0x19a4c116b8d2d0c8",
	"0x1e376c085141ab53",
	"0x2748774cdf8eeb99",
	"0x34b0bcb5e19b48a8",
	"0x391c0cb3c5c95a63",
	"0x4ed8aa4ae3418acb",
	"0x5b9cca4f7763e373",
	"0x682e6ff3d6b2b8a3",
	"0x748f82ee5defb2fc",
	"0x78a5636f43172f60",
	"0x84c87814a1f0ab72",
	"0x8cc702081a6439ec",
	"0x90befffa23631e28",
	"0xa4506cebde82bde9",
	"0xbef9a3f7b2c67915",
	"0xc67178f2e372532b",
	"0xca273eceea26619c",
	"0xd186b8c721c0c207",
	"0xeada7dd6cde0eb1e",
	"0xf57d4f7fee6ed178",
	"0x06f067aa72176fba",
	"0x0a637dc5a2c898a6",
	"0x113f9804bef90dae",
	"0x1b710b35131c471b",
	"0x28db77f523047d84",
	"0x32caab7b40c72493",
	"0x3c9ebe0a15c9bebc",
	"0x431d67c49c100d4c",
	"0x4cc5d4becb3e42b6",
	"0x597f299cfc657e2a",
	"0x5fcb6fab3ad6faec",
	"0x6c44198c4a475817"
].map((n) => BigInt(n))))();
const SHA512_Kh$1 = /* @__PURE__ */ (() => K512[0])();
const SHA512_Kl$1 = /* @__PURE__ */ (() => K512[1])();
const SHA512_W_H$1 = /* @__PURE__ */ new Uint32Array(80);
const SHA512_W_L$1 = /* @__PURE__ */ new Uint32Array(80);
var SHA512$1 = class extends HashMD {
	constructor(outputLen = 64) {
		super(128, outputLen, 16, false);
		this.Ah = SHA512_IV[0] | 0;
		this.Al = SHA512_IV[1] | 0;
		this.Bh = SHA512_IV[2] | 0;
		this.Bl = SHA512_IV[3] | 0;
		this.Ch = SHA512_IV[4] | 0;
		this.Cl = SHA512_IV[5] | 0;
		this.Dh = SHA512_IV[6] | 0;
		this.Dl = SHA512_IV[7] | 0;
		this.Eh = SHA512_IV[8] | 0;
		this.El = SHA512_IV[9] | 0;
		this.Fh = SHA512_IV[10] | 0;
		this.Fl = SHA512_IV[11] | 0;
		this.Gh = SHA512_IV[12] | 0;
		this.Gl = SHA512_IV[13] | 0;
		this.Hh = SHA512_IV[14] | 0;
		this.Hl = SHA512_IV[15] | 0;
	}
	get() {
		const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		return [
			Ah,
			Al,
			Bh,
			Bl,
			Ch,
			Cl,
			Dh,
			Dl,
			Eh,
			El,
			Fh,
			Fl,
			Gh,
			Gl,
			Hh,
			Hl
		];
	}
	set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
		this.Ah = Ah | 0;
		this.Al = Al | 0;
		this.Bh = Bh | 0;
		this.Bl = Bl | 0;
		this.Ch = Ch | 0;
		this.Cl = Cl | 0;
		this.Dh = Dh | 0;
		this.Dl = Dl | 0;
		this.Eh = Eh | 0;
		this.El = El | 0;
		this.Fh = Fh | 0;
		this.Fl = Fl | 0;
		this.Gh = Gh | 0;
		this.Gl = Gl | 0;
		this.Hh = Hh | 0;
		this.Hl = Hl | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) {
			SHA512_W_H$1[i] = view.getUint32(offset);
			SHA512_W_L$1[i] = view.getUint32(offset += 4);
		}
		for (let i = 16; i < 80; i++) {
			const W15h = SHA512_W_H$1[i - 15] | 0;
			const W15l = SHA512_W_L$1[i - 15] | 0;
			const s0h = rotrSH$1(W15h, W15l, 1) ^ rotrSH$1(W15h, W15l, 8) ^ shrSH$1(W15h, W15l, 7);
			const s0l = rotrSL$1(W15h, W15l, 1) ^ rotrSL$1(W15h, W15l, 8) ^ shrSL$1(W15h, W15l, 7);
			const W2h = SHA512_W_H$1[i - 2] | 0;
			const W2l = SHA512_W_L$1[i - 2] | 0;
			const s1h = rotrSH$1(W2h, W2l, 19) ^ rotrBH$1(W2h, W2l, 61) ^ shrSH$1(W2h, W2l, 6);
			const s1l = rotrSL$1(W2h, W2l, 19) ^ rotrBL$1(W2h, W2l, 61) ^ shrSL$1(W2h, W2l, 6);
			const SUMl = add4L$1(s0l, s1l, SHA512_W_L$1[i - 7], SHA512_W_L$1[i - 16]);
			const SUMh = add4H$1(SUMl, s0h, s1h, SHA512_W_H$1[i - 7], SHA512_W_H$1[i - 16]);
			SHA512_W_H$1[i] = SUMh | 0;
			SHA512_W_L$1[i] = SUMl | 0;
		}
		let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		for (let i = 0; i < 80; i++) {
			const sigma1h = rotrSH$1(Eh, El, 14) ^ rotrSH$1(Eh, El, 18) ^ rotrBH$1(Eh, El, 41);
			const sigma1l = rotrSL$1(Eh, El, 14) ^ rotrSL$1(Eh, El, 18) ^ rotrBL$1(Eh, El, 41);
			const CHIh = Eh & Fh ^ ~Eh & Gh;
			const CHIl = El & Fl ^ ~El & Gl;
			const T1ll = add5L$1(Hl, sigma1l, CHIl, SHA512_Kl$1[i], SHA512_W_L$1[i]);
			const T1h = add5H$1(T1ll, Hh, sigma1h, CHIh, SHA512_Kh$1[i], SHA512_W_H$1[i]);
			const T1l = T1ll | 0;
			const sigma0h = rotrSH$1(Ah, Al, 28) ^ rotrBH$1(Ah, Al, 34) ^ rotrBH$1(Ah, Al, 39);
			const sigma0l = rotrSL$1(Ah, Al, 28) ^ rotrBL$1(Ah, Al, 34) ^ rotrBL$1(Ah, Al, 39);
			const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
			const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
			Hh = Gh | 0;
			Hl = Gl | 0;
			Gh = Fh | 0;
			Gl = Fl | 0;
			Fh = Eh | 0;
			Fl = El | 0;
			({h: Eh, l: El} = add$1(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
			Dh = Ch | 0;
			Dl = Cl | 0;
			Ch = Bh | 0;
			Cl = Bl | 0;
			Bh = Ah | 0;
			Bl = Al | 0;
			const All = add3L$1(T1l, sigma0l, MAJl);
			Ah = add3H$1(All, T1h, sigma0h, MAJh);
			Al = All | 0;
		}
		({h: Ah, l: Al} = add$1(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
		({h: Bh, l: Bl} = add$1(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
		({h: Ch, l: Cl} = add$1(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
		({h: Dh, l: Dl} = add$1(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
		({h: Eh, l: El} = add$1(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
		({h: Fh, l: Fl} = add$1(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
		({h: Gh, l: Gl} = add$1(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
		({h: Hh, l: Hl} = add$1(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
		this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
	}
	roundClean() {
		clean$1(SHA512_W_H$1, SHA512_W_L$1);
	}
	destroy() {
		clean$1(this.buffer);
		this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
};
/**
* SHA2-256 hash function from RFC 4634.
*
* It is the fastest JS hash, even faster than Blake3.
* To break sha256 using birthday attack, attackers need to try 2^128 hashes.
* BTC network is doing 2^70 hashes/sec (2^95 hashes/year) as per 2025.
*/
const sha256$2 = /* @__PURE__ */ createHasher(() => new SHA256$1());
/** SHA2-512 hash function from RFC 4634. */
const sha512$3 = /* @__PURE__ */ createHasher(() => new SHA512$1());
// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/hmac.js
/**
* HMAC: RFC2104 message authentication code.
* @module
*/
var HMAC$1 = class extends Hash$1 {
	constructor(hash, _key) {
		super();
		this.finished = false;
		this.destroyed = false;
		ahash(hash);
		const key = toBytes$2(_key);
		this.iHash = hash.create();
		if (typeof this.iHash.update !== "function") throw new Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen;
		this.outputLen = this.iHash.outputLen;
		const blockLen = this.blockLen;
		const pad = new Uint8Array(blockLen);
		pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
		for (let i = 0; i < pad.length; i++) pad[i] ^= 54;
		this.iHash.update(pad);
		this.oHash = hash.create();
		for (let i = 0; i < pad.length; i++) pad[i] ^= 106;
		this.oHash.update(pad);
		clean$1(pad);
	}
	update(buf) {
		aexists$1(this);
		this.iHash.update(buf);
		return this;
	}
	digestInto(out) {
		aexists$1(this);
		abytes$1(out, this.outputLen);
		this.finished = true;
		this.iHash.digestInto(out);
		this.oHash.update(out);
		this.oHash.digestInto(out);
		this.destroy();
	}
	digest() {
		const out = new Uint8Array(this.oHash.outputLen);
		this.digestInto(out);
		return out;
	}
	_cloneInto(to) {
		to || (to = Object.create(Object.getPrototypeOf(this), {}));
		const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
		to = to;
		to.finished = finished;
		to.destroyed = destroyed;
		to.blockLen = blockLen;
		to.outputLen = outputLen;
		to.oHash = oHash._cloneInto(to.oHash);
		to.iHash = iHash._cloneInto(to.iHash);
		return to;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = true;
		this.oHash.destroy();
		this.iHash.destroy();
	}
};
/**
* HMAC: RFC2104 message authentication code.
* @param hash - function that would be used e.g. sha256
* @param key - message key
* @param message - message data
* @example
* import { hmac } from '@noble/hashes/hmac';
* import { sha256 } from '@noble/hashes/sha2';
* const mac1 = hmac(sha256, 'key', 'message');
*/
const hmac$1 = (hash, key, message) => new HMAC$1(hash, key).update(message).digest();
hmac$1.create = (hash, key) => new HMAC$1(hash, key);
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/abstract/curve.js
/**
* Methods for elliptic curve multiplication by scalars.
* Contains wNAF, pippenger.
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$8 = BigInt(0);
const _1n$9 = BigInt(1);
function negateCt(condition, item) {
	const neg = item.negate();
	return condition ? neg : item;
}
/**
* Takes a bunch of Projective Points but executes only one
* inversion on all of them. Inversion is very slow operation,
* so this improves performance massively.
* Optimization: converts a list of projective points to a list of identical points with Z=1.
*/
function normalizeZ(c, points) {
	const invertedZs = FpInvertBatch$1(c.Fp, points.map((p) => p.Z));
	return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
function validateW(W, bits) {
	if (!Number.isSafeInteger(W) || W <= 0 || W > bits) throw new Error("invalid window size, expected [1.." + bits + "], got W=" + W);
}
function calcWOpts(W, scalarBits) {
	validateW(W, scalarBits);
	const windows = Math.ceil(scalarBits / W) + 1;
	const windowSize = 2 ** (W - 1);
	const maxNumber = 2 ** W;
	return {
		windows,
		windowSize,
		mask: bitMask$1(W),
		maxNumber,
		shiftBy: BigInt(W)
	};
}
function calcOffsets(n, window, wOpts) {
	const { windowSize, mask, maxNumber, shiftBy } = wOpts;
	let wbits = Number(n & mask);
	let nextN = n >> shiftBy;
	if (wbits > windowSize) {
		wbits -= maxNumber;
		nextN += _1n$9;
	}
	const offsetStart = window * windowSize;
	const offset = offsetStart + Math.abs(wbits) - 1;
	const isZero = wbits === 0;
	const isNeg = wbits < 0;
	const isNegF = window % 2 !== 0;
	return {
		nextN,
		offset,
		isZero,
		isNeg,
		isNegF,
		offsetF: offsetStart
	};
}
function validateMSMPoints(points, c) {
	if (!Array.isArray(points)) throw new Error("array expected");
	points.forEach((p, i) => {
		if (!(p instanceof c)) throw new Error("invalid point at index " + i);
	});
}
function validateMSMScalars(scalars, field) {
	if (!Array.isArray(scalars)) throw new Error("array of scalars expected");
	scalars.forEach((s, i) => {
		if (!field.isValid(s)) throw new Error("invalid scalar at index " + i);
	});
}
const pointPrecomputes = /* @__PURE__ */ new WeakMap();
const pointWindowSizes = /* @__PURE__ */ new WeakMap();
function getW(P) {
	return pointWindowSizes.get(P) || 1;
}
function assert0(n) {
	if (n !== _0n$8) throw new Error("invalid wNAF");
}
/**
* Elliptic curve multiplication of Point by scalar. Fragile.
* Table generation takes **30MB of ram and 10ms on high-end CPU**,
* but may take much longer on slow devices. Actual generation will happen on
* first call of `multiply()`. By default, `BASE` point is precomputed.
*
* Scalars should always be less than curve order: this should be checked inside of a curve itself.
* Creates precomputation tables for fast multiplication:
* - private scalar is split by fixed size windows of W bits
* - every window point is collected from window's table & added to accumulator
* - since windows are different, same point inside tables won't be accessed more than once per calc
* - each multiplication is 'Math.ceil(CURVE_ORDER / 𝑊) + 1' point additions (fixed for any scalar)
* - +1 window is neccessary for wNAF
* - wNAF reduces table size: 2x less memory + 2x faster generation, but 10% slower multiplication
*
* @todo Research returning 2d JS array of windows, instead of a single window.
* This would allow windows to be in different memory locations
*/
var wNAF$1 = class {
	constructor(Point, bits) {
		this.BASE = Point.BASE;
		this.ZERO = Point.ZERO;
		this.Fn = Point.Fn;
		this.bits = bits;
	}
	_unsafeLadder(elm, n, p = this.ZERO) {
		let d = elm;
		while (n > _0n$8) {
			if (n & _1n$9) p = p.add(d);
			d = d.double();
			n >>= _1n$9;
		}
		return p;
	}
	/**
	* Creates a wNAF precomputation window. Used for caching.
	* Default window size is set by `utils.precompute()` and is equal to 8.
	* Number of precomputed points depends on the curve size:
	* 2^(𝑊−1) * (Math.ceil(𝑛 / 𝑊) + 1), where:
	* - 𝑊 is the window size
	* - 𝑛 is the bitlength of the curve order.
	* For a 256-bit curve and window size 8, the number of precomputed points is 128 * 33 = 4224.
	* @param point Point instance
	* @param W window size
	* @returns precomputed point tables flattened to a single array
	*/
	precomputeWindow(point, W) {
		const { windows, windowSize } = calcWOpts(W, this.bits);
		const points = [];
		let p = point;
		let base = p;
		for (let window = 0; window < windows; window++) {
			base = p;
			points.push(base);
			for (let i = 1; i < windowSize; i++) {
				base = base.add(p);
				points.push(base);
			}
			p = base.double();
		}
		return points;
	}
	/**
	* Implements ec multiplication using precomputed tables and w-ary non-adjacent form.
	* More compact implementation:
	* https://github.com/paulmillr/noble-secp256k1/blob/47cb1669b6e506ad66b35fe7d76132ae97465da2/index.ts#L502-L541
	* @returns real and fake (for const-time) points
	*/
	wNAF(W, precomputes, n) {
		if (!this.Fn.isValid(n)) throw new Error("invalid scalar");
		let p = this.ZERO;
		let f = this.BASE;
		const wo = calcWOpts(W, this.bits);
		for (let window = 0; window < wo.windows; window++) {
			const { nextN, offset, isZero, isNeg, isNegF, offsetF } = calcOffsets(n, window, wo);
			n = nextN;
			if (isZero) f = f.add(negateCt(isNegF, precomputes[offsetF]));
			else p = p.add(negateCt(isNeg, precomputes[offset]));
		}
		assert0(n);
		return {
			p,
			f
		};
	}
	/**
	* Implements ec unsafe (non const-time) multiplication using precomputed tables and w-ary non-adjacent form.
	* @param acc accumulator point to add result of multiplication
	* @returns point
	*/
	wNAFUnsafe(W, precomputes, n, acc = this.ZERO) {
		const wo = calcWOpts(W, this.bits);
		for (let window = 0; window < wo.windows; window++) {
			if (n === _0n$8) break;
			const { nextN, offset, isZero, isNeg } = calcOffsets(n, window, wo);
			n = nextN;
			if (isZero) continue;
			else {
				const item = precomputes[offset];
				acc = acc.add(isNeg ? item.negate() : item);
			}
		}
		assert0(n);
		return acc;
	}
	getPrecomputes(W, point, transform) {
		let comp = pointPrecomputes.get(point);
		if (!comp) {
			comp = this.precomputeWindow(point, W);
			if (W !== 1) {
				if (typeof transform === "function") comp = transform(comp);
				pointPrecomputes.set(point, comp);
			}
		}
		return comp;
	}
	cached(point, scalar, transform) {
		const W = getW(point);
		return this.wNAF(W, this.getPrecomputes(W, point, transform), scalar);
	}
	unsafe(point, scalar, transform, prev) {
		const W = getW(point);
		if (W === 1) return this._unsafeLadder(point, scalar, prev);
		return this.wNAFUnsafe(W, this.getPrecomputes(W, point, transform), scalar, prev);
	}
	createCache(P, W) {
		validateW(W, this.bits);
		pointWindowSizes.set(P, W);
		pointPrecomputes.delete(P);
	}
	hasCache(elm) {
		return getW(elm) !== 1;
	}
};
/**
* Endomorphism-specific multiplication for Koblitz curves.
* Cost: 128 dbl, 0-256 adds.
*/
function mulEndoUnsafe(Point, point, k1, k2) {
	let acc = point;
	let p1 = Point.ZERO;
	let p2 = Point.ZERO;
	while (k1 > _0n$8 || k2 > _0n$8) {
		if (k1 & _1n$9) p1 = p1.add(acc);
		if (k2 & _1n$9) p2 = p2.add(acc);
		acc = acc.double();
		k1 >>= _1n$9;
		k2 >>= _1n$9;
	}
	return {
		p1,
		p2
	};
}
/**
* Pippenger algorithm for multi-scalar multiplication (MSM, Pa + Qb + Rc + ...).
* 30x faster vs naive addition on L=4096, 10x faster than precomputes.
* For N=254bit, L=1, it does: 1024 ADD + 254 DBL. For L=5: 1536 ADD + 254 DBL.
* Algorithmically constant-time (for same L), even when 1 point + scalar, or when scalar = 0.
* @param c Curve Point constructor
* @param fieldN field over CURVE.N - important that it's not over CURVE.P
* @param points array of L curve points
* @param scalars array of L scalars (aka secret keys / bigints)
*/
function pippenger(c, fieldN, points, scalars) {
	validateMSMPoints(points, c);
	validateMSMScalars(scalars, fieldN);
	const plength = points.length;
	const slength = scalars.length;
	if (plength !== slength) throw new Error("arrays of points and scalars must have equal length");
	const zero = c.ZERO;
	const wbits = bitLen$1(BigInt(plength));
	let windowSize = 1;
	if (wbits > 12) windowSize = wbits - 3;
	else if (wbits > 4) windowSize = wbits - 2;
	else if (wbits > 0) windowSize = 2;
	const MASK = bitMask$1(windowSize);
	const buckets = new Array(Number(MASK) + 1).fill(zero);
	const lastBits = Math.floor((fieldN.BITS - 1) / windowSize) * windowSize;
	let sum = zero;
	for (let i = lastBits; i >= 0; i -= windowSize) {
		buckets.fill(zero);
		for (let j = 0; j < slength; j++) {
			const scalar = scalars[j];
			const wbits = Number(scalar >> BigInt(i) & MASK);
			buckets[wbits] = buckets[wbits].add(points[j]);
		}
		let resI = zero;
		for (let j = buckets.length - 1, sumI = zero; j > 0; j--) {
			sumI = sumI.add(buckets[j]);
			resI = resI.add(sumI);
		}
		sum = sum.add(resI);
		if (i !== 0) for (let j = 0; j < windowSize; j++) sum = sum.double();
	}
	return sum;
}
function createField(order, field, isLE) {
	if (field) {
		if (field.ORDER !== order) throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
		validateField$1(field);
		return field;
	} else return Field$1(order, { isLE });
}
/** Validates CURVE opts and creates fields */
function _createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
	if (FpFnLE === void 0) FpFnLE = type === "edwards";
	if (!CURVE || typeof CURVE !== "object") throw new Error(`expected valid ${type} CURVE object`);
	for (const p of [
		"p",
		"n",
		"h"
	]) {
		const val = CURVE[p];
		if (!(typeof val === "bigint" && val > _0n$8)) throw new Error(`CURVE.${p} must be positive bigint`);
	}
	const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
	const Fn = createField(CURVE.n, curveOpts.Fn, FpFnLE);
	const params = [
		"Gx",
		"Gy",
		"a",
		type === "weierstrass" ? "b" : "d"
	];
	for (const p of params) if (!Fp.isValid(CURVE[p])) throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
	CURVE = Object.freeze(Object.assign({}, CURVE));
	return {
		CURVE,
		Fp,
		Fn
	};
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/abstract/weierstrass.js
/**
* Short Weierstrass curve methods. The formula is: y² = x³ + ax + b.
*
* ### Design rationale for types
*
* * Interaction between classes from different curves should fail:
*   `k256.Point.BASE.add(p256.Point.BASE)`
* * For this purpose we want to use `instanceof` operator, which is fast and works during runtime
* * Different calls of `curve()` would return different classes -
*   `curve(params) !== curve(params)`: if somebody decided to monkey-patch their curve,
*   it won't affect others
*
* TypeScript can't infer types for classes created inside a function. Classes is one instance
* of nominative types in TypeScript and interfaces only check for shape, so it's hard to create
* unique type for every function call.
*
* We can use generic types via some param, like curve opts, but that would:
*     1. Enable interaction between `curve(params)` and `curve(params)` (curves of same params)
*     which is hard to debug.
*     2. Params can be generic and we can't enforce them to be constant value:
*     if somebody creates curve from non-constant params,
*     it would be allowed to interact with other curves with non-constant params
*
* @todo https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-7.html#unique-symbol
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const divNearest$1 = (num, den) => (num + (num >= 0 ? den : -den) / _2n$7) / den;
/**
* Splits scalar for GLV endomorphism.
*/
function _splitEndoScalar(k, basis, n) {
	const [[a1, b1], [a2, b2]] = basis;
	const c1 = divNearest$1(b2 * k, n);
	const c2 = divNearest$1(-b1 * k, n);
	let k1 = k - c1 * a1 - c2 * a2;
	let k2 = -c1 * b1 - c2 * b2;
	const k1neg = k1 < _0n$7;
	const k2neg = k2 < _0n$7;
	if (k1neg) k1 = -k1;
	if (k2neg) k2 = -k2;
	const MAX_NUM = bitMask$1(Math.ceil(bitLen$1(n) / 2)) + _1n$8;
	if (k1 < _0n$7 || k1 >= MAX_NUM || k2 < _0n$7 || k2 >= MAX_NUM) throw new Error("splitScalar (endomorphism): failed, k=" + k);
	return {
		k1neg,
		k1,
		k2neg,
		k2
	};
}
function validateSigFormat(format) {
	if (![
		"compact",
		"recovered",
		"der"
	].includes(format)) throw new Error("Signature format must be \"compact\", \"recovered\", or \"der\"");
	return format;
}
function validateSigOpts(opts, def) {
	const optsn = {};
	for (let optName of Object.keys(def)) optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
	_abool2(optsn.lowS, "lowS");
	_abool2(optsn.prehash, "prehash");
	if (optsn.format !== void 0) validateSigFormat(optsn.format);
	return optsn;
}
var DERErr = class extends Error {
	constructor(m = "") {
		super(m);
	}
};
/**
* ASN.1 DER encoding utilities. ASN is very complex & fragile. Format:
*
*     [0x30 (SEQUENCE), bytelength, 0x02 (INTEGER), intLength, R, 0x02 (INTEGER), intLength, S]
*
* Docs: https://letsencrypt.org/docs/a-warm-welcome-to-asn1-and-der/, https://luca.ntop.org/Teaching/Appunti/asn1.html
*/
const DER$1 = {
	Err: DERErr,
	_tlv: {
		encode: (tag, data) => {
			const { Err: E } = DER$1;
			if (tag < 0 || tag > 256) throw new E("tlv.encode: wrong tag");
			if (data.length & 1) throw new E("tlv.encode: unpadded data");
			const dataLen = data.length / 2;
			const len = numberToHexUnpadded$1(dataLen);
			if (len.length / 2 & 128) throw new E("tlv.encode: long form length too big");
			const lenLen = dataLen > 127 ? numberToHexUnpadded$1(len.length / 2 | 128) : "";
			return numberToHexUnpadded$1(tag) + lenLen + len + data;
		},
		decode(tag, data) {
			const { Err: E } = DER$1;
			let pos = 0;
			if (tag < 0 || tag > 256) throw new E("tlv.encode: wrong tag");
			if (data.length < 2 || data[pos++] !== tag) throw new E("tlv.decode: wrong tlv");
			const first = data[pos++];
			const isLong = !!(first & 128);
			let length = 0;
			if (!isLong) length = first;
			else {
				const lenLen = first & 127;
				if (!lenLen) throw new E("tlv.decode(long): indefinite length not supported");
				if (lenLen > 4) throw new E("tlv.decode(long): byte length is too big");
				const lengthBytes = data.subarray(pos, pos + lenLen);
				if (lengthBytes.length !== lenLen) throw new E("tlv.decode: length bytes not complete");
				if (lengthBytes[0] === 0) throw new E("tlv.decode(long): zero leftmost byte");
				for (const b of lengthBytes) length = length << 8 | b;
				pos += lenLen;
				if (length < 128) throw new E("tlv.decode(long): not minimal encoding");
			}
			const v = data.subarray(pos, pos + length);
			if (v.length !== length) throw new E("tlv.decode: wrong value length");
			return {
				v,
				l: data.subarray(pos + length)
			};
		}
	},
	_int: {
		encode(num) {
			const { Err: E } = DER$1;
			if (num < _0n$7) throw new E("integer: negative integers are not allowed");
			let hex = numberToHexUnpadded$1(num);
			if (Number.parseInt(hex[0], 16) & 8) hex = "00" + hex;
			if (hex.length & 1) throw new E("unexpected DER parsing assertion: unpadded hex");
			return hex;
		},
		decode(data) {
			const { Err: E } = DER$1;
			if (data[0] & 128) throw new E("invalid signature integer: negative");
			if (data[0] === 0 && !(data[1] & 128)) throw new E("invalid signature integer: unnecessary leading zero");
			return bytesToNumberBE$1(data);
		}
	},
	toSig(hex) {
		const { Err: E, _int: int, _tlv: tlv } = DER$1;
		const data = ensureBytes$1("signature", hex);
		const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
		if (seqLeftBytes.length) throw new E("invalid signature: left bytes after parsing");
		const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
		const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
		if (sLeftBytes.length) throw new E("invalid signature: left bytes after parsing");
		return {
			r: int.decode(rBytes),
			s: int.decode(sBytes)
		};
	},
	hexFromSig(sig) {
		const { _tlv: tlv, _int: int } = DER$1;
		const seq = tlv.encode(2, int.encode(sig.r)) + tlv.encode(2, int.encode(sig.s));
		return tlv.encode(48, seq);
	}
};
const _0n$7 = BigInt(0);
const _1n$8 = BigInt(1);
const _2n$7 = BigInt(2);
const _3n$2 = BigInt(3);
const _4n$1 = BigInt(4);
function _normFnElement(Fn, key) {
	const { BYTES: expected } = Fn;
	let num;
	if (typeof key === "bigint") num = key;
	else {
		let bytes = ensureBytes$1("private key", key);
		try {
			num = Fn.fromBytes(bytes);
		} catch (error) {
			throw new Error(`invalid private key: expected ui8a of size ${expected}, got ${typeof key}`);
		}
	}
	if (!Fn.isValidNot0(num)) throw new Error("invalid private key: out of range [1..N-1]");
	return num;
}
/**
* Creates weierstrass Point constructor, based on specified curve options.
*
* @example
```js
const opts = {
p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
h: BigInt(1),
a: BigInt('0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc'),
b: BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'),
Gx: BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
Gy: BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'),
};
const p256_Point = weierstrass(opts);
```
*/
function weierstrassN(params, extraOpts = {}) {
	const validated = _createCurveFields("weierstrass", params, extraOpts);
	const { Fp, Fn } = validated;
	let CURVE = validated.CURVE;
	const { h: cofactor, n: CURVE_ORDER } = CURVE;
	_validateObject(extraOpts, {}, {
		allowInfinityPoint: "boolean",
		clearCofactor: "function",
		isTorsionFree: "function",
		fromBytes: "function",
		toBytes: "function",
		endo: "object",
		wrapPrivateKey: "boolean"
	});
	const { endo } = extraOpts;
	if (endo) {
		if (!Fp.is0(CURVE.a) || typeof endo.beta !== "bigint" || !Array.isArray(endo.basises)) throw new Error("invalid endo: expected \"beta\": bigint and \"basises\": array");
	}
	const lengths = getWLengths(Fp, Fn);
	function assertCompressionIsSupported() {
		if (!Fp.isOdd) throw new Error("compression is not supported: Field does not have .isOdd()");
	}
	function pointToBytes(_c, point, isCompressed) {
		const { x, y } = point.toAffine();
		const bx = Fp.toBytes(x);
		_abool2(isCompressed, "isCompressed");
		if (isCompressed) {
			assertCompressionIsSupported();
			return concatBytes$2(pprefix(!Fp.isOdd(y)), bx);
		} else return concatBytes$2(Uint8Array.of(4), bx, Fp.toBytes(y));
	}
	function pointFromBytes(bytes) {
		_abytes2(bytes, void 0, "Point");
		const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
		const length = bytes.length;
		const head = bytes[0];
		const tail = bytes.subarray(1);
		if (length === comp && (head === 2 || head === 3)) {
			const x = Fp.fromBytes(tail);
			if (!Fp.isValid(x)) throw new Error("bad point: is not on curve, wrong x");
			const y2 = weierstrassEquation(x);
			let y;
			try {
				y = Fp.sqrt(y2);
			} catch (sqrtError) {
				const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
				throw new Error("bad point: is not on curve, sqrt error" + err);
			}
			assertCompressionIsSupported();
			const isYOdd = Fp.isOdd(y);
			if ((head & 1) === 1 !== isYOdd) y = Fp.neg(y);
			return {
				x,
				y
			};
		} else if (length === uncomp && head === 4) {
			const L = Fp.BYTES;
			const x = Fp.fromBytes(tail.subarray(0, L));
			const y = Fp.fromBytes(tail.subarray(L, L * 2));
			if (!isValidXY(x, y)) throw new Error("bad point: is not on curve");
			return {
				x,
				y
			};
		} else throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
	}
	const encodePoint = extraOpts.toBytes || pointToBytes;
	const decodePoint = extraOpts.fromBytes || pointFromBytes;
	function weierstrassEquation(x) {
		const x2 = Fp.sqr(x);
		const x3 = Fp.mul(x2, x);
		return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
	}
	/** Checks whether equation holds for given x, y: y² == x³ + ax + b */
	function isValidXY(x, y) {
		const left = Fp.sqr(y);
		const right = weierstrassEquation(x);
		return Fp.eql(left, right);
	}
	if (!isValidXY(CURVE.Gx, CURVE.Gy)) throw new Error("bad curve params: generator point");
	const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n$2), _4n$1);
	const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
	if (Fp.is0(Fp.add(_4a3, _27b2))) throw new Error("bad curve params: a or b");
	/** Asserts coordinate is valid: 0 <= n < Fp.ORDER. */
	function acoord(title, n, banZero = false) {
		if (!Fp.isValid(n) || banZero && Fp.is0(n)) throw new Error(`bad point coordinate ${title}`);
		return n;
	}
	function aprjpoint(other) {
		if (!(other instanceof Point)) throw new Error("ProjectivePoint expected");
	}
	function splitEndoScalarN(k) {
		if (!endo || !endo.basises) throw new Error("no endo");
		return _splitEndoScalar(k, endo.basises, Fn.ORDER);
	}
	const toAffineMemo = memoized((p, iz) => {
		const { X, Y, Z } = p;
		if (Fp.eql(Z, Fp.ONE)) return {
			x: X,
			y: Y
		};
		const is0 = p.is0();
		if (iz == null) iz = is0 ? Fp.ONE : Fp.inv(Z);
		const x = Fp.mul(X, iz);
		const y = Fp.mul(Y, iz);
		const zz = Fp.mul(Z, iz);
		if (is0) return {
			x: Fp.ZERO,
			y: Fp.ZERO
		};
		if (!Fp.eql(zz, Fp.ONE)) throw new Error("invZ was invalid");
		return {
			x,
			y
		};
	});
	const assertValidMemo = memoized((p) => {
		if (p.is0()) {
			if (extraOpts.allowInfinityPoint && !Fp.is0(p.Y)) return;
			throw new Error("bad point: ZERO");
		}
		const { x, y } = p.toAffine();
		if (!Fp.isValid(x) || !Fp.isValid(y)) throw new Error("bad point: x or y not field elements");
		if (!isValidXY(x, y)) throw new Error("bad point: equation left != right");
		if (!p.isTorsionFree()) throw new Error("bad point: not in prime-order subgroup");
		return true;
	});
	function finishEndo(endoBeta, k1p, k2p, k1neg, k2neg) {
		k2p = new Point(Fp.mul(k2p.X, endoBeta), k2p.Y, k2p.Z);
		k1p = negateCt(k1neg, k1p);
		k2p = negateCt(k2neg, k2p);
		return k1p.add(k2p);
	}
	/**
	* Projective Point works in 3d / projective (homogeneous) coordinates:(X, Y, Z) ∋ (x=X/Z, y=Y/Z).
	* Default Point works in 2d / affine coordinates: (x, y).
	* We're doing calculations in projective, because its operations don't require costly inversion.
	*/
	class Point {
		/** Does NOT validate if the point is valid. Use `.assertValidity()`. */
		constructor(X, Y, Z) {
			this.X = acoord("x", X);
			this.Y = acoord("y", Y, true);
			this.Z = acoord("z", Z);
			Object.freeze(this);
		}
		static CURVE() {
			return CURVE;
		}
		/** Does NOT validate if the point is valid. Use `.assertValidity()`. */
		static fromAffine(p) {
			const { x, y } = p || {};
			if (!p || !Fp.isValid(x) || !Fp.isValid(y)) throw new Error("invalid affine point");
			if (p instanceof Point) throw new Error("projective point not allowed");
			if (Fp.is0(x) && Fp.is0(y)) return Point.ZERO;
			return new Point(x, y, Fp.ONE);
		}
		static fromBytes(bytes) {
			const P = Point.fromAffine(decodePoint(_abytes2(bytes, void 0, "point")));
			P.assertValidity();
			return P;
		}
		static fromHex(hex) {
			return Point.fromBytes(ensureBytes$1("pointHex", hex));
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		/**
		*
		* @param windowSize
		* @param isLazy true will defer table computation until the first multiplication
		* @returns
		*/
		precompute(windowSize = 8, isLazy = true) {
			wnaf.createCache(this, windowSize);
			if (!isLazy) this.multiply(_3n$2);
			return this;
		}
		/** A point on curve is valid if it conforms to equation. */
		assertValidity() {
			assertValidMemo(this);
		}
		hasEvenY() {
			const { y } = this.toAffine();
			if (!Fp.isOdd) throw new Error("Field doesn't support isOdd");
			return !Fp.isOdd(y);
		}
		/** Compare one point to another. */
		equals(other) {
			aprjpoint(other);
			const { X: X1, Y: Y1, Z: Z1 } = this;
			const { X: X2, Y: Y2, Z: Z2 } = other;
			const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
			const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
			return U1 && U2;
		}
		/** Flips point to one corresponding to (x, -y) in Affine coordinates. */
		negate() {
			return new Point(this.X, Fp.neg(this.Y), this.Z);
		}
		double() {
			const { a, b } = CURVE;
			const b3 = Fp.mul(b, _3n$2);
			const { X: X1, Y: Y1, Z: Z1 } = this;
			let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
			let t0 = Fp.mul(X1, X1);
			let t1 = Fp.mul(Y1, Y1);
			let t2 = Fp.mul(Z1, Z1);
			let t3 = Fp.mul(X1, Y1);
			t3 = Fp.add(t3, t3);
			Z3 = Fp.mul(X1, Z1);
			Z3 = Fp.add(Z3, Z3);
			X3 = Fp.mul(a, Z3);
			Y3 = Fp.mul(b3, t2);
			Y3 = Fp.add(X3, Y3);
			X3 = Fp.sub(t1, Y3);
			Y3 = Fp.add(t1, Y3);
			Y3 = Fp.mul(X3, Y3);
			X3 = Fp.mul(t3, X3);
			Z3 = Fp.mul(b3, Z3);
			t2 = Fp.mul(a, t2);
			t3 = Fp.sub(t0, t2);
			t3 = Fp.mul(a, t3);
			t3 = Fp.add(t3, Z3);
			Z3 = Fp.add(t0, t0);
			t0 = Fp.add(Z3, t0);
			t0 = Fp.add(t0, t2);
			t0 = Fp.mul(t0, t3);
			Y3 = Fp.add(Y3, t0);
			t2 = Fp.mul(Y1, Z1);
			t2 = Fp.add(t2, t2);
			t0 = Fp.mul(t2, t3);
			X3 = Fp.sub(X3, t0);
			Z3 = Fp.mul(t2, t1);
			Z3 = Fp.add(Z3, Z3);
			Z3 = Fp.add(Z3, Z3);
			return new Point(X3, Y3, Z3);
		}
		add(other) {
			aprjpoint(other);
			const { X: X1, Y: Y1, Z: Z1 } = this;
			const { X: X2, Y: Y2, Z: Z2 } = other;
			let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
			const a = CURVE.a;
			const b3 = Fp.mul(CURVE.b, _3n$2);
			let t0 = Fp.mul(X1, X2);
			let t1 = Fp.mul(Y1, Y2);
			let t2 = Fp.mul(Z1, Z2);
			let t3 = Fp.add(X1, Y1);
			let t4 = Fp.add(X2, Y2);
			t3 = Fp.mul(t3, t4);
			t4 = Fp.add(t0, t1);
			t3 = Fp.sub(t3, t4);
			t4 = Fp.add(X1, Z1);
			let t5 = Fp.add(X2, Z2);
			t4 = Fp.mul(t4, t5);
			t5 = Fp.add(t0, t2);
			t4 = Fp.sub(t4, t5);
			t5 = Fp.add(Y1, Z1);
			X3 = Fp.add(Y2, Z2);
			t5 = Fp.mul(t5, X3);
			X3 = Fp.add(t1, t2);
			t5 = Fp.sub(t5, X3);
			Z3 = Fp.mul(a, t4);
			X3 = Fp.mul(b3, t2);
			Z3 = Fp.add(X3, Z3);
			X3 = Fp.sub(t1, Z3);
			Z3 = Fp.add(t1, Z3);
			Y3 = Fp.mul(X3, Z3);
			t1 = Fp.add(t0, t0);
			t1 = Fp.add(t1, t0);
			t2 = Fp.mul(a, t2);
			t4 = Fp.mul(b3, t4);
			t1 = Fp.add(t1, t2);
			t2 = Fp.sub(t0, t2);
			t2 = Fp.mul(a, t2);
			t4 = Fp.add(t4, t2);
			t0 = Fp.mul(t1, t4);
			Y3 = Fp.add(Y3, t0);
			t0 = Fp.mul(t5, t4);
			X3 = Fp.mul(t3, X3);
			X3 = Fp.sub(X3, t0);
			t0 = Fp.mul(t3, t1);
			Z3 = Fp.mul(t5, Z3);
			Z3 = Fp.add(Z3, t0);
			return new Point(X3, Y3, Z3);
		}
		subtract(other) {
			return this.add(other.negate());
		}
		is0() {
			return this.equals(Point.ZERO);
		}
		/**
		* Constant time multiplication.
		* Uses wNAF method. Windowed method may be 10% faster,
		* but takes 2x longer to generate and consumes 2x memory.
		* Uses precomputes when available.
		* Uses endomorphism for Koblitz curves.
		* @param scalar by which the point would be multiplied
		* @returns New point
		*/
		multiply(scalar) {
			const { endo } = extraOpts;
			if (!Fn.isValidNot0(scalar)) throw new Error("invalid scalar: out of range");
			let point, fake;
			const mul = (n) => wnaf.cached(this, n, (p) => normalizeZ(Point, p));
			/** See docs for {@link EndomorphismOpts} */
			if (endo) {
				const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(scalar);
				const { p: k1p, f: k1f } = mul(k1);
				const { p: k2p, f: k2f } = mul(k2);
				fake = k1f.add(k2f);
				point = finishEndo(endo.beta, k1p, k2p, k1neg, k2neg);
			} else {
				const { p, f } = mul(scalar);
				point = p;
				fake = f;
			}
			return normalizeZ(Point, [point, fake])[0];
		}
		/**
		* Non-constant-time multiplication. Uses double-and-add algorithm.
		* It's faster, but should only be used when you don't care about
		* an exposed secret key e.g. sig verification, which works over *public* keys.
		*/
		multiplyUnsafe(sc) {
			const { endo } = extraOpts;
			const p = this;
			if (!Fn.isValid(sc)) throw new Error("invalid scalar: out of range");
			if (sc === _0n$7 || p.is0()) return Point.ZERO;
			if (sc === _1n$8) return p;
			if (wnaf.hasCache(this)) return this.multiply(sc);
			if (endo) {
				const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(sc);
				const { p1, p2 } = mulEndoUnsafe(Point, p, k1, k2);
				return finishEndo(endo.beta, p1, p2, k1neg, k2neg);
			} else return wnaf.unsafe(p, sc);
		}
		multiplyAndAddUnsafe(Q, a, b) {
			const sum = this.multiplyUnsafe(a).add(Q.multiplyUnsafe(b));
			return sum.is0() ? void 0 : sum;
		}
		/**
		* Converts Projective point to affine (x, y) coordinates.
		* @param invertedZ Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
		*/
		toAffine(invertedZ) {
			return toAffineMemo(this, invertedZ);
		}
		/**
		* Checks whether Point is free of torsion elements (is in prime subgroup).
		* Always torsion-free for cofactor=1 curves.
		*/
		isTorsionFree() {
			const { isTorsionFree } = extraOpts;
			if (cofactor === _1n$8) return true;
			if (isTorsionFree) return isTorsionFree(Point, this);
			return wnaf.unsafe(this, CURVE_ORDER).is0();
		}
		clearCofactor() {
			const { clearCofactor } = extraOpts;
			if (cofactor === _1n$8) return this;
			if (clearCofactor) return clearCofactor(Point, this);
			return this.multiplyUnsafe(cofactor);
		}
		isSmallOrder() {
			return this.multiplyUnsafe(cofactor).is0();
		}
		toBytes(isCompressed = true) {
			_abool2(isCompressed, "isCompressed");
			this.assertValidity();
			return encodePoint(Point, this, isCompressed);
		}
		toHex(isCompressed = true) {
			return bytesToHex$1(this.toBytes(isCompressed));
		}
		toString() {
			return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
		}
		get px() {
			return this.X;
		}
		get py() {
			return this.X;
		}
		get pz() {
			return this.Z;
		}
		toRawBytes(isCompressed = true) {
			return this.toBytes(isCompressed);
		}
		_setWindowSize(windowSize) {
			this.precompute(windowSize);
		}
		static normalizeZ(points) {
			return normalizeZ(Point, points);
		}
		static msm(points, scalars) {
			return pippenger(Point, Fn, points, scalars);
		}
		static fromPrivateKey(privateKey) {
			return Point.BASE.multiply(_normFnElement(Fn, privateKey));
		}
	}
	Point.BASE = new Point(CURVE.Gx, CURVE.Gy, Fp.ONE);
	Point.ZERO = new Point(Fp.ZERO, Fp.ONE, Fp.ZERO);
	Point.Fp = Fp;
	Point.Fn = Fn;
	const bits = Fn.BITS;
	const wnaf = new wNAF$1(Point, extraOpts.endo ? Math.ceil(bits / 2) : bits);
	Point.BASE.precompute(8);
	return Point;
}
function pprefix(hasEvenY) {
	return Uint8Array.of(hasEvenY ? 2 : 3);
}
function getWLengths(Fp, Fn) {
	return {
		secretKey: Fn.BYTES,
		publicKey: 1 + Fp.BYTES,
		publicKeyUncompressed: 1 + 2 * Fp.BYTES,
		publicKeyHasPrefix: true,
		signature: 2 * Fn.BYTES
	};
}
/**
* Sometimes users only need getPublicKey, getSharedSecret, and secret key handling.
* This helper ensures no signature functionality is present. Less code, smaller bundle size.
*/
function ecdh(Point, ecdhOpts = {}) {
	const { Fn } = Point;
	const randomBytes_ = ecdhOpts.randomBytes || randomBytes$3;
	const lengths = Object.assign(getWLengths(Point.Fp, Fn), { seed: getMinHashLength$1(Fn.ORDER) });
	function isValidSecretKey(secretKey) {
		try {
			return !!_normFnElement(Fn, secretKey);
		} catch (error) {
			return false;
		}
	}
	function isValidPublicKey(publicKey, isCompressed) {
		const { publicKey: comp, publicKeyUncompressed } = lengths;
		try {
			const l = publicKey.length;
			if (isCompressed === true && l !== comp) return false;
			if (isCompressed === false && l !== publicKeyUncompressed) return false;
			return !!Point.fromBytes(publicKey);
		} catch (error) {
			return false;
		}
	}
	/**
	* Produces cryptographically secure secret key from random of size
	* (groupLen + ceil(groupLen / 2)) with modulo bias being negligible.
	*/
	function randomSecretKey(seed = randomBytes_(lengths.seed)) {
		return mapHashToField$1(_abytes2(seed, lengths.seed, "seed"), Fn.ORDER);
	}
	/**
	* Computes public key for a secret key. Checks for validity of the secret key.
	* @param isCompressed whether to return compact (default), or full key
	* @returns Public key, full when isCompressed=false; short when isCompressed=true
	*/
	function getPublicKey(secretKey, isCompressed = true) {
		return Point.BASE.multiply(_normFnElement(Fn, secretKey)).toBytes(isCompressed);
	}
	function keygen(seed) {
		const secretKey = randomSecretKey(seed);
		return {
			secretKey,
			publicKey: getPublicKey(secretKey)
		};
	}
	/**
	* Quick and dirty check for item being public key. Does not validate hex, or being on-curve.
	*/
	function isProbPub(item) {
		if (typeof item === "bigint") return false;
		if (item instanceof Point) return true;
		const { secretKey, publicKey, publicKeyUncompressed } = lengths;
		if (Fn.allowedLengths || secretKey === publicKey) return void 0;
		const l = ensureBytes$1("key", item).length;
		return l === publicKey || l === publicKeyUncompressed;
	}
	/**
	* ECDH (Elliptic Curve Diffie Hellman).
	* Computes shared public key from secret key A and public key B.
	* Checks: 1) secret key validity 2) shared key is on-curve.
	* Does NOT hash the result.
	* @param isCompressed whether to return compact (default), or full key
	* @returns shared public key
	*/
	function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
		if (isProbPub(secretKeyA) === true) throw new Error("first arg must be private key");
		if (isProbPub(publicKeyB) === false) throw new Error("second arg must be public key");
		const s = _normFnElement(Fn, secretKeyA);
		return Point.fromHex(publicKeyB).multiply(s).toBytes(isCompressed);
	}
	return Object.freeze({
		getPublicKey,
		getSharedSecret,
		keygen,
		Point,
		utils: {
			isValidSecretKey,
			isValidPublicKey,
			randomSecretKey,
			isValidPrivateKey: isValidSecretKey,
			randomPrivateKey: randomSecretKey,
			normPrivateKeyToScalar: (key) => _normFnElement(Fn, key),
			precompute(windowSize = 8, point = Point.BASE) {
				return point.precompute(windowSize, false);
			}
		},
		lengths
	});
}
/**
* Creates ECDSA signing interface for given elliptic curve `Point` and `hash` function.
* We need `hash` for 2 features:
* 1. Message prehash-ing. NOT used if `sign` / `verify` are called with `prehash: false`
* 2. k generation in `sign`, using HMAC-drbg(hash)
*
* ECDSAOpts are only rarely needed.
*
* @example
* ```js
* const p256_Point = weierstrass(...);
* const p256_sha256 = ecdsa(p256_Point, sha256);
* const p256_sha224 = ecdsa(p256_Point, sha224);
* const p256_sha224_r = ecdsa(p256_Point, sha224, { randomBytes: (length) => { ... } });
* ```
*/
function ecdsa(Point, hash, ecdsaOpts = {}) {
	ahash(hash);
	_validateObject(ecdsaOpts, {}, {
		hmac: "function",
		lowS: "boolean",
		randomBytes: "function",
		bits2int: "function",
		bits2int_modN: "function"
	});
	const randomBytes = ecdsaOpts.randomBytes || randomBytes$3;
	const hmac = ecdsaOpts.hmac || ((key, ...msgs) => hmac$1(hash, key, concatBytes$2(...msgs)));
	const { Fp, Fn } = Point;
	const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn;
	const { keygen, getPublicKey, getSharedSecret, utils, lengths } = ecdh(Point, ecdsaOpts);
	const defaultSigOpts = {
		prehash: false,
		lowS: typeof ecdsaOpts.lowS === "boolean" ? ecdsaOpts.lowS : false,
		format: void 0,
		extraEntropy: false
	};
	const defaultSigOpts_format = "compact";
	function isBiggerThanHalfOrder(number) {
		return number > CURVE_ORDER >> _1n$8;
	}
	function validateRS(title, num) {
		if (!Fn.isValidNot0(num)) throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
		return num;
	}
	function validateSigLength(bytes, format) {
		validateSigFormat(format);
		const size = lengths.signature;
		return _abytes2(bytes, format === "compact" ? size : format === "recovered" ? size + 1 : void 0, `${format} signature`);
	}
	/**
	* ECDSA signature with its (r, s) properties. Supports compact, recovered & DER representations.
	*/
	class Signature {
		constructor(r, s, recovery) {
			this.r = validateRS("r", r);
			this.s = validateRS("s", s);
			if (recovery != null) this.recovery = recovery;
			Object.freeze(this);
		}
		static fromBytes(bytes, format = defaultSigOpts_format) {
			validateSigLength(bytes, format);
			let recid;
			if (format === "der") {
				const { r, s } = DER$1.toSig(_abytes2(bytes));
				return new Signature(r, s);
			}
			if (format === "recovered") {
				recid = bytes[0];
				format = "compact";
				bytes = bytes.subarray(1);
			}
			const L = Fn.BYTES;
			const r = bytes.subarray(0, L);
			const s = bytes.subarray(L, L * 2);
			return new Signature(Fn.fromBytes(r), Fn.fromBytes(s), recid);
		}
		static fromHex(hex, format) {
			return this.fromBytes(hexToBytes$1(hex), format);
		}
		addRecoveryBit(recovery) {
			return new Signature(this.r, this.s, recovery);
		}
		recoverPublicKey(messageHash) {
			const FIELD_ORDER = Fp.ORDER;
			const { r, s, recovery: rec } = this;
			if (rec == null || ![
				0,
				1,
				2,
				3
			].includes(rec)) throw new Error("recovery id invalid");
			if (CURVE_ORDER * _2n$7 < FIELD_ORDER && rec > 1) throw new Error("recovery id is ambiguous for h>1 curve");
			const radj = rec === 2 || rec === 3 ? r + CURVE_ORDER : r;
			if (!Fp.isValid(radj)) throw new Error("recovery id 2 or 3 invalid");
			const x = Fp.toBytes(radj);
			const R = Point.fromBytes(concatBytes$2(pprefix((rec & 1) === 0), x));
			const ir = Fn.inv(radj);
			const h = bits2int_modN(ensureBytes$1("msgHash", messageHash));
			const u1 = Fn.create(-h * ir);
			const u2 = Fn.create(s * ir);
			const Q = Point.BASE.multiplyUnsafe(u1).add(R.multiplyUnsafe(u2));
			if (Q.is0()) throw new Error("point at infinify");
			Q.assertValidity();
			return Q;
		}
		hasHighS() {
			return isBiggerThanHalfOrder(this.s);
		}
		toBytes(format = defaultSigOpts_format) {
			validateSigFormat(format);
			if (format === "der") return hexToBytes$1(DER$1.hexFromSig(this));
			const r = Fn.toBytes(this.r);
			const s = Fn.toBytes(this.s);
			if (format === "recovered") {
				if (this.recovery == null) throw new Error("recovery bit must be present");
				return concatBytes$2(Uint8Array.of(this.recovery), r, s);
			}
			return concatBytes$2(r, s);
		}
		toHex(format) {
			return bytesToHex$1(this.toBytes(format));
		}
		assertValidity() {}
		static fromCompact(hex) {
			return Signature.fromBytes(ensureBytes$1("sig", hex), "compact");
		}
		static fromDER(hex) {
			return Signature.fromBytes(ensureBytes$1("sig", hex), "der");
		}
		normalizeS() {
			return this.hasHighS() ? new Signature(this.r, Fn.neg(this.s), this.recovery) : this;
		}
		toDERRawBytes() {
			return this.toBytes("der");
		}
		toDERHex() {
			return bytesToHex$1(this.toBytes("der"));
		}
		toCompactRawBytes() {
			return this.toBytes("compact");
		}
		toCompactHex() {
			return bytesToHex$1(this.toBytes("compact"));
		}
	}
	const bits2int = ecdsaOpts.bits2int || function bits2int_def(bytes) {
		if (bytes.length > 8192) throw new Error("input is too large");
		const num = bytesToNumberBE$1(bytes);
		const delta = bytes.length * 8 - fnBits;
		return delta > 0 ? num >> BigInt(delta) : num;
	};
	const bits2int_modN = ecdsaOpts.bits2int_modN || function bits2int_modN_def(bytes) {
		return Fn.create(bits2int(bytes));
	};
	const ORDER_MASK = bitMask$1(fnBits);
	/** Converts to bytes. Checks if num in `[0..ORDER_MASK-1]` e.g.: `[0..2^256-1]`. */
	function int2octets(num) {
		aInRange("num < 2^" + fnBits, num, _0n$7, ORDER_MASK);
		return Fn.toBytes(num);
	}
	function validateMsgAndHash(message, prehash) {
		_abytes2(message, void 0, "message");
		return prehash ? _abytes2(hash(message), void 0, "prehashed message") : message;
	}
	/**
	* Steps A, D of RFC6979 3.2.
	* Creates RFC6979 seed; converts msg/privKey to numbers.
	* Used only in sign, not in verify.
	*
	* Warning: we cannot assume here that message has same amount of bytes as curve order,
	* this will be invalid at least for P521. Also it can be bigger for P224 + SHA256.
	*/
	function prepSig(message, privateKey, opts) {
		if (["recovered", "canonical"].some((k) => k in opts)) throw new Error("sign() legacy options not supported");
		const { lowS, prehash, extraEntropy } = validateSigOpts(opts, defaultSigOpts);
		message = validateMsgAndHash(message, prehash);
		const h1int = bits2int_modN(message);
		const d = _normFnElement(Fn, privateKey);
		const seedArgs = [int2octets(d), int2octets(h1int)];
		if (extraEntropy != null && extraEntropy !== false) {
			const e = extraEntropy === true ? randomBytes(lengths.secretKey) : extraEntropy;
			seedArgs.push(ensureBytes$1("extraEntropy", e));
		}
		const seed = concatBytes$2(...seedArgs);
		const m = h1int;
		function k2sig(kBytes) {
			const k = bits2int(kBytes);
			if (!Fn.isValidNot0(k)) return;
			const ik = Fn.inv(k);
			const q = Point.BASE.multiply(k).toAffine();
			const r = Fn.create(q.x);
			if (r === _0n$7) return;
			const s = Fn.create(ik * Fn.create(m + r * d));
			if (s === _0n$7) return;
			let recovery = (q.x === r ? 0 : 2) | Number(q.y & _1n$8);
			let normS = s;
			if (lowS && isBiggerThanHalfOrder(s)) {
				normS = Fn.neg(s);
				recovery ^= 1;
			}
			return new Signature(r, normS, recovery);
		}
		return {
			seed,
			k2sig
		};
	}
	/**
	* Signs message hash with a secret key.
	*
	* ```
	* sign(m, d) where
	*   k = rfc6979_hmac_drbg(m, d)
	*   (x, y) = G × k
	*   r = x mod n
	*   s = (m + dr) / k mod n
	* ```
	*/
	function sign(message, secretKey, opts = {}) {
		message = ensureBytes$1("message", message);
		const { seed, k2sig } = prepSig(message, secretKey, opts);
		return createHmacDrbg$1(hash.outputLen, Fn.BYTES, hmac)(seed, k2sig);
	}
	function tryParsingSig(sg) {
		let sig = void 0;
		const isHex = typeof sg === "string" || isBytes$1(sg);
		const isObj = !isHex && sg !== null && typeof sg === "object" && typeof sg.r === "bigint" && typeof sg.s === "bigint";
		if (!isHex && !isObj) throw new Error("invalid signature, expected Uint8Array, hex string or Signature instance");
		if (isObj) sig = new Signature(sg.r, sg.s);
		else if (isHex) {
			try {
				sig = Signature.fromBytes(ensureBytes$1("sig", sg), "der");
			} catch (derError) {
				if (!(derError instanceof DER$1.Err)) throw derError;
			}
			if (!sig) try {
				sig = Signature.fromBytes(ensureBytes$1("sig", sg), "compact");
			} catch (error) {
				return false;
			}
		}
		if (!sig) return false;
		return sig;
	}
	/**
	* Verifies a signature against message and public key.
	* Rejects lowS signatures by default: see {@link ECDSAVerifyOpts}.
	* Implements section 4.1.4 from https://www.secg.org/sec1-v2.pdf:
	*
	* ```
	* verify(r, s, h, P) where
	*   u1 = hs^-1 mod n
	*   u2 = rs^-1 mod n
	*   R = u1⋅G + u2⋅P
	*   mod(R.x, n) == r
	* ```
	*/
	function verify(signature, message, publicKey, opts = {}) {
		const { lowS, prehash, format } = validateSigOpts(opts, defaultSigOpts);
		publicKey = ensureBytes$1("publicKey", publicKey);
		message = validateMsgAndHash(ensureBytes$1("message", message), prehash);
		if ("strict" in opts) throw new Error("options.strict was renamed to lowS");
		const sig = format === void 0 ? tryParsingSig(signature) : Signature.fromBytes(ensureBytes$1("sig", signature), format);
		if (sig === false) return false;
		try {
			const P = Point.fromBytes(publicKey);
			if (lowS && sig.hasHighS()) return false;
			const { r, s } = sig;
			const h = bits2int_modN(message);
			const is = Fn.inv(s);
			const u1 = Fn.create(h * is);
			const u2 = Fn.create(r * is);
			const R = Point.BASE.multiplyUnsafe(u1).add(P.multiplyUnsafe(u2));
			if (R.is0()) return false;
			return Fn.create(R.x) === r;
		} catch (e) {
			return false;
		}
	}
	function recoverPublicKey(signature, message, opts = {}) {
		const { prehash } = validateSigOpts(opts, defaultSigOpts);
		message = validateMsgAndHash(message, prehash);
		return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
	}
	return Object.freeze({
		keygen,
		getPublicKey,
		getSharedSecret,
		utils,
		lengths,
		Point,
		sign,
		verify,
		recoverPublicKey,
		Signature,
		hash
	});
}
function _weierstrass_legacy_opts_to_new(c) {
	const CURVE = {
		a: c.a,
		b: c.b,
		p: c.Fp.ORDER,
		n: c.n,
		h: c.h,
		Gx: c.Gx,
		Gy: c.Gy
	};
	const Fp = c.Fp;
	let allowedLengths = c.allowedPrivateKeyLengths ? Array.from(new Set(c.allowedPrivateKeyLengths.map((l) => Math.ceil(l / 2)))) : void 0;
	return {
		CURVE,
		curveOpts: {
			Fp,
			Fn: Field$1(CURVE.n, {
				BITS: c.nBitLength,
				allowedLengths,
				modFromBytes: c.wrapPrivateKey
			}),
			allowInfinityPoint: c.allowInfinityPoint,
			endo: c.endo,
			isTorsionFree: c.isTorsionFree,
			clearCofactor: c.clearCofactor,
			fromBytes: c.fromBytes,
			toBytes: c.toBytes
		}
	};
}
function _ecdsa_legacy_opts_to_new(c) {
	const { CURVE, curveOpts } = _weierstrass_legacy_opts_to_new(c);
	const ecdsaOpts = {
		hmac: c.hmac,
		randomBytes: c.randomBytes,
		lowS: c.lowS,
		bits2int: c.bits2int,
		bits2int_modN: c.bits2int_modN
	};
	return {
		CURVE,
		curveOpts,
		hash: c.hash,
		ecdsaOpts
	};
}
function _ecdsa_new_output_to_legacy(c, _ecdsa) {
	const Point = _ecdsa.Point;
	return Object.assign({}, _ecdsa, {
		ProjectivePoint: Point,
		CURVE: Object.assign({}, c, nLength$1(Point.Fn.ORDER, Point.Fn.BITS))
	});
}
function weierstrass$1(c) {
	const { CURVE, curveOpts, hash, ecdsaOpts } = _ecdsa_legacy_opts_to_new(c);
	return _ecdsa_new_output_to_legacy(c, ecdsa(weierstrassN(CURVE, curveOpts), hash, ecdsaOpts));
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/_shortw_utils.js
/**
* Utilities for short weierstrass curves, combined with noble-hashes.
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
/** @deprecated use new `weierstrass()` and `ecdsa()` methods */
function createCurve$1(curveDef, defHash) {
	const create = (hash) => weierstrass$1({
		...curveDef,
		hash
	});
	return {
		...create(defHash),
		create
	};
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/secp256k1.js
/**
* SECG secp256k1. See [pdf](https://www.secg.org/sec2-v2.pdf).
*
* Belongs to Koblitz curves: it has efficiently-computable GLV endomorphism ψ,
* check out {@link EndomorphismOpts}. Seems to be rigid (not backdoored).
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const secp256k1_CURVE = {
	p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
	n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
	h: BigInt(1),
	a: BigInt(0),
	b: BigInt(7),
	Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
	Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
};
const secp256k1_ENDO = {
	beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
	basises: [[BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")], [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]]
};
const _2n$6 = /* @__PURE__ */ BigInt(2);
/**
* √n = n^((p+1)/4) for fields p = 3 mod 4. We unwrap the loop and multiply bit-by-bit.
* (P+1n/4n).toString(2) would produce bits [223x 1, 0, 22x 1, 4x 0, 11, 00]
*/
function sqrtMod$1(y) {
	const P = secp256k1_CURVE.p;
	const _3n = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
	const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
	const b2 = y * y * y % P;
	const b3 = b2 * b2 * y % P;
	const b11 = pow2$1(pow2$1(pow2$1(b3, _3n, P) * b3 % P, _3n, P) * b3 % P, _2n$6, P) * b2 % P;
	const b22 = pow2$1(b11, _11n, P) * b11 % P;
	const b44 = pow2$1(b22, _22n, P) * b22 % P;
	const b88 = pow2$1(b44, _44n, P) * b44 % P;
	const root = pow2$1(pow2$1(pow2$1(pow2$1(pow2$1(pow2$1(b88, _88n, P) * b88 % P, _44n, P) * b44 % P, _3n, P) * b3 % P, _23n, P) * b22 % P, _6n, P) * b2 % P, _2n$6, P);
	if (!Fpk1.eql(Fpk1.sqr(root), y)) throw new Error("Cannot find square root");
	return root;
}
const Fpk1 = Field$1(secp256k1_CURVE.p, { sqrt: sqrtMod$1 });
/**
* secp256k1 curve, ECDSA and ECDH methods.
*
* Field: `2n**256n - 2n**32n - 2n**9n - 2n**8n - 2n**7n - 2n**6n - 2n**4n - 1n`
*
* @example
* ```js
* import { secp256k1 } from '@noble/curves/secp256k1';
* const { secretKey, publicKey } = secp256k1.keygen();
* const msg = new TextEncoder().encode('hello');
* const sig = secp256k1.sign(msg, secretKey);
* const isValid = secp256k1.verify(sig, msg, publicKey) === true;
* ```
*/
const secp256k1$1 = createCurve$1({
	...secp256k1_CURVE,
	Fp: Fpk1,
	lowS: true,
	endo: secp256k1_ENDO
}, sha256$2);
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/legacy.js
/**

SHA1 (RFC 3174), MD5 (RFC 1321) and RIPEMD160 (RFC 2286) legacy, weak hash functions.
Don't use them in a new protocol. What "weak" means:

- Collisions can be made with 2^18 effort in MD5, 2^60 in SHA1, 2^80 in RIPEMD160.
- No practical pre-image attacks (only theoretical, 2^123.4)
- HMAC seems kinda ok: https://datatracker.ietf.org/doc/html/rfc6151
* @module
*/
const Rho160 = /* @__PURE__ */ Uint8Array.from([
	7,
	4,
	13,
	1,
	10,
	6,
	15,
	3,
	12,
	0,
	9,
	5,
	2,
	14,
	11,
	8
]);
const Id160 = /* @__PURE__ */ (() => Uint8Array.from(new Array(16).fill(0).map((_, i) => i)))();
const Pi160 = /* @__PURE__ */ (() => Id160.map((i) => (9 * i + 5) % 16))();
const idxLR = /* @__PURE__ */ (() => {
	const res = [[Id160], [Pi160]];
	for (let i = 0; i < 4; i++) for (let j of res) j.push(j[i].map((k) => Rho160[k]));
	return res;
})();
const idxL$1 = /* @__PURE__ */ (() => idxLR[0])();
const idxR$1 = /* @__PURE__ */ (() => idxLR[1])();
const shifts160 = /* @__PURE__ */ [
	[
		11,
		14,
		15,
		12,
		5,
		8,
		7,
		9,
		11,
		13,
		14,
		15,
		6,
		7,
		9,
		8
	],
	[
		12,
		13,
		11,
		15,
		6,
		9,
		9,
		7,
		12,
		15,
		11,
		13,
		7,
		8,
		7,
		7
	],
	[
		13,
		15,
		14,
		11,
		7,
		7,
		6,
		8,
		13,
		14,
		13,
		12,
		5,
		5,
		6,
		9
	],
	[
		14,
		11,
		12,
		14,
		8,
		6,
		5,
		5,
		15,
		12,
		15,
		14,
		9,
		9,
		8,
		6
	],
	[
		15,
		12,
		13,
		13,
		9,
		5,
		8,
		6,
		14,
		11,
		12,
		11,
		8,
		6,
		5,
		5
	]
].map((i) => Uint8Array.from(i));
const shiftsL160 = /* @__PURE__ */ idxL$1.map((idx, i) => idx.map((j) => shifts160[i][j]));
const shiftsR160 = /* @__PURE__ */ idxR$1.map((idx, i) => idx.map((j) => shifts160[i][j]));
const Kl160 = /* @__PURE__ */ Uint32Array.from([
	0,
	0x5a827999,
	0x6ed9eba1,
	0x8f1bbcdc,
	0xa953fd4e
]);
const Kr160 = /* @__PURE__ */ Uint32Array.from([
	0x50a28be6,
	0x5c4dd124,
	0x6d703ef3,
	0x7a6d76e9,
	0
]);
function ripemd_f(group, x, y, z) {
	if (group === 0) return x ^ y ^ z;
	if (group === 1) return x & y | ~x & z;
	if (group === 2) return (x | ~y) ^ z;
	if (group === 3) return x & z | y & ~z;
	return x ^ (y | ~z);
}
const BUF_160 = /* @__PURE__ */ new Uint32Array(16);
var RIPEMD160$1 = class extends HashMD$1 {
	constructor() {
		super(64, 20, 8, true);
		this.h0 = 0x67452301;
		this.h1 = -271733879;
		this.h2 = -0x67452302;
		this.h3 = 271733878;
		this.h4 = -0x3c2d1e10;
	}
	get() {
		const { h0, h1, h2, h3, h4 } = this;
		return [
			h0,
			h1,
			h2,
			h3,
			h4
		];
	}
	set(h0, h1, h2, h3, h4) {
		this.h0 = h0 | 0;
		this.h1 = h1 | 0;
		this.h2 = h2 | 0;
		this.h3 = h3 | 0;
		this.h4 = h4 | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) BUF_160[i] = view.getUint32(offset, true);
		let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
		for (let group = 0; group < 5; group++) {
			const rGroup = 4 - group;
			const hbl = Kl160[group], hbr = Kr160[group];
			const rl = idxL$1[group], rr = idxR$1[group];
			const sl = shiftsL160[group], sr = shiftsR160[group];
			for (let i = 0; i < 16; i++) {
				const tl = rotl$3(al + ripemd_f(group, bl, cl, dl) + BUF_160[rl[i]] + hbl, sl[i]) + el | 0;
				al = el, el = dl, dl = rotl$3(cl, 10) | 0, cl = bl, bl = tl;
			}
			for (let i = 0; i < 16; i++) {
				const tr = rotl$3(ar + ripemd_f(rGroup, br, cr, dr) + BUF_160[rr[i]] + hbr, sr[i]) + er | 0;
				ar = er, er = dr, dr = rotl$3(cr, 10) | 0, cr = br, br = tr;
			}
		}
		this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
	}
	roundClean() {
		clean$2(BUF_160);
	}
	destroy() {
		this.destroyed = true;
		clean$2(this.buffer);
		this.set(0, 0, 0, 0, 0);
	}
};
/**
* RIPEMD-160 - a legacy hash function from 1990s.
* * https://homes.esat.kuleuven.be/~bosselae/ripemd160.html
* * https://homes.esat.kuleuven.be/~bosselae/ripemd160/pdf/AB-9601/AB-9601.pdf
*/
const ripemd160$2 = /* @__PURE__ */ createHasher$1(() => new RIPEMD160$1());
// node_modules/.pnpm/@scure+bip32@1.7.0/node_modules/@scure/bip32/lib/esm/index.js
/**
* @module BIP32 hierarchical deterministic (HD) wallets over secp256k1.
* @example
* ```js
* import { HDKey } from "@scure/bip32";
* const hdkey1 = HDKey.fromMasterSeed(seed);
* const hdkey2 = HDKey.fromExtendedKey(base58key);
* const hdkey3 = HDKey.fromJSON({ xpriv: string });
*
* // props
* [hdkey1.depth, hdkey1.index, hdkey1.chainCode];
* console.log(hdkey2.privateKey, hdkey2.publicKey);
* console.log(hdkey3.derive("m/0/2147483647'/1"));
* const sig = hdkey3.sign(hash);
* hdkey3.verify(hash, sig);
* ```
*/
/*! scure-bip32 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) */
const Point$1 = secp256k1$1.ProjectivePoint;
const base58check = createBase58check(sha256$3);
function bytesToNumber(bytes) {
	abytes$3(bytes);
	const h = bytes.length === 0 ? "0" : bytesToHex$2(bytes);
	return BigInt("0x" + h);
}
function numberToBytes(num) {
	if (typeof num !== "bigint") throw new Error("bigint expected");
	return hexToBytes$2(num.toString(16).padStart(64, "0"));
}
const MASTER_SECRET = utf8ToBytes$4("Bitcoin seed");
const BITCOIN_VERSIONS = {
	private: 76066276,
	public: 76067358
};
const HARDENED_OFFSET = 0x80000000;
const hash160 = (data) => ripemd160$2(sha256$3(data));
const fromU32 = (data) => createView$3(data).getUint32(0, false);
const toU32 = (n) => {
	if (!Number.isSafeInteger(n) || n < 0 || n > 2 ** 32 - 1) throw new Error("invalid number, should be from 0 to 2**32-1, got " + n);
	const buf = /* @__PURE__ */ new Uint8Array(4);
	createView$3(buf).setUint32(0, n, false);
	return buf;
};
var HDKey = class HDKey {
	get fingerprint() {
		if (!this.pubHash) throw new Error("No publicKey set!");
		return fromU32(this.pubHash);
	}
	get identifier() {
		return this.pubHash;
	}
	get pubKeyHash() {
		return this.pubHash;
	}
	get privateKey() {
		return this.privKeyBytes || null;
	}
	get publicKey() {
		return this.pubKey || null;
	}
	get privateExtendedKey() {
		const priv = this.privateKey;
		if (!priv) throw new Error("No private key");
		return base58check.encode(this.serialize(this.versions.private, concatBytes$3(new Uint8Array([0]), priv)));
	}
	get publicExtendedKey() {
		if (!this.pubKey) throw new Error("No public key");
		return base58check.encode(this.serialize(this.versions.public, this.pubKey));
	}
	static fromMasterSeed(seed, versions = BITCOIN_VERSIONS) {
		abytes$3(seed);
		if (8 * seed.length < 128 || 8 * seed.length > 512) throw new Error("HDKey: seed length must be between 128 and 512 bits; 256 bits is advised, got " + seed.length);
		const I = hmac$2(sha512$4, MASTER_SECRET, seed);
		return new HDKey({
			versions,
			chainCode: I.slice(32),
			privateKey: I.slice(0, 32)
		});
	}
	static fromExtendedKey(base58key, versions = BITCOIN_VERSIONS) {
		const keyBuffer = base58check.decode(base58key);
		const keyView = createView$3(keyBuffer);
		const version = keyView.getUint32(0, false);
		const opt = {
			versions,
			depth: keyBuffer[4],
			parentFingerprint: keyView.getUint32(5, false),
			index: keyView.getUint32(9, false),
			chainCode: keyBuffer.slice(13, 45)
		};
		const key = keyBuffer.slice(45);
		const isPriv = key[0] === 0;
		if (version !== versions[isPriv ? "private" : "public"]) throw new Error("Version mismatch");
		if (isPriv) return new HDKey({
			...opt,
			privateKey: key.slice(1)
		});
		else return new HDKey({
			...opt,
			publicKey: key
		});
	}
	static fromJSON(json) {
		return HDKey.fromExtendedKey(json.xpriv);
	}
	constructor(opt) {
		this.depth = 0;
		this.index = 0;
		this.chainCode = null;
		this.parentFingerprint = 0;
		if (!opt || typeof opt !== "object") throw new Error("HDKey.constructor must not be called directly");
		this.versions = opt.versions || BITCOIN_VERSIONS;
		this.depth = opt.depth || 0;
		this.chainCode = opt.chainCode || null;
		this.index = opt.index || 0;
		this.parentFingerprint = opt.parentFingerprint || 0;
		if (!this.depth) {
			if (this.parentFingerprint || this.index) throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
		}
		if (opt.publicKey && opt.privateKey) throw new Error("HDKey: publicKey and privateKey at same time.");
		if (opt.privateKey) {
			if (!secp256k1$1.utils.isValidPrivateKey(opt.privateKey)) throw new Error("Invalid private key");
			this.privKey = typeof opt.privateKey === "bigint" ? opt.privateKey : bytesToNumber(opt.privateKey);
			this.privKeyBytes = numberToBytes(this.privKey);
			this.pubKey = secp256k1$1.getPublicKey(opt.privateKey, true);
		} else if (opt.publicKey) this.pubKey = Point$1.fromHex(opt.publicKey).toRawBytes(true);
		else throw new Error("HDKey: no public or private key provided");
		this.pubHash = hash160(this.pubKey);
	}
	derive(path) {
		if (!/^[mM]'?/.test(path)) throw new Error("Path must start with \"m\" or \"M\"");
		if (/^[mM]'?$/.test(path)) return this;
		const parts = path.replace(/^[mM]'?\//, "").split("/");
		let child = this;
		for (const c of parts) {
			const m = /^(\d+)('?)$/.exec(c);
			const m1 = m && m[1];
			if (!m || m.length !== 3 || typeof m1 !== "string") throw new Error("invalid child index: " + c);
			let idx = +m1;
			if (!Number.isSafeInteger(idx) || idx >= 0x80000000) throw new Error("Invalid index");
			if (m[2] === "'") idx += HARDENED_OFFSET;
			child = child.deriveChild(idx);
		}
		return child;
	}
	deriveChild(index) {
		if (!this.pubKey || !this.chainCode) throw new Error("No publicKey or chainCode set");
		let data = toU32(index);
		if (index >= 0x80000000) {
			const priv = this.privateKey;
			if (!priv) throw new Error("Could not derive hardened child key");
			data = concatBytes$3(new Uint8Array([0]), priv, data);
		} else data = concatBytes$3(this.pubKey, data);
		const I = hmac$2(sha512$4, this.chainCode, data);
		const childTweak = bytesToNumber(I.slice(0, 32));
		const chainCode = I.slice(32);
		if (!secp256k1$1.utils.isValidPrivateKey(childTweak)) throw new Error("Tweak bigger than curve order");
		const opt = {
			versions: this.versions,
			chainCode,
			depth: this.depth + 1,
			parentFingerprint: this.fingerprint,
			index
		};
		try {
			if (this.privateKey) {
				const added = mod$1(this.privKey + childTweak, secp256k1$1.CURVE.n);
				if (!secp256k1$1.utils.isValidPrivateKey(added)) throw new Error("The tweak was out of range or the resulted private key is invalid");
				opt.privateKey = added;
			} else {
				const added = Point$1.fromHex(this.pubKey).add(Point$1.fromPrivateKey(childTweak));
				if (added.equals(Point$1.ZERO)) throw new Error("The tweak was equal to negative P, which made the result key invalid");
				opt.publicKey = added.toRawBytes(true);
			}
			return new HDKey(opt);
		} catch (err) {
			return this.deriveChild(index + 1);
		}
	}
	sign(hash) {
		if (!this.privateKey) throw new Error("No privateKey set!");
		abytes$3(hash, 32);
		return secp256k1$1.sign(hash, this.privKey).toCompactRawBytes();
	}
	verify(hash, signature) {
		abytes$3(hash, 32);
		abytes$3(signature, 64);
		if (!this.publicKey) throw new Error("No publicKey set!");
		let sig;
		try {
			sig = secp256k1$1.Signature.fromCompact(signature);
		} catch (error) {
			return false;
		}
		return secp256k1$1.verify(sig, hash, this.publicKey);
	}
	wipePrivateData() {
		this.privKey = void 0;
		if (this.privKeyBytes) {
			this.privKeyBytes.fill(0);
			this.privKeyBytes = void 0;
		}
		return this;
	}
	toJSON() {
		return {
			xpriv: this.privateExtendedKey,
			xpub: this.publicExtendedKey
		};
	}
	serialize(version, key) {
		if (!this.chainCode) throw new Error("No chainCode set");
		abytes$3(key, 33);
		return concatBytes$3(toU32(version), new Uint8Array([this.depth]), toU32(this.parentFingerprint), toU32(this.index), this.chainCode, key);
	}
};
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/sha512.js
/**
* SHA2-512 a.k.a. sha512 and sha384. It is slower than sha256 in js because u64 operations are slow.
*
* Check out [RFC 4634](https://datatracker.ietf.org/doc/html/rfc4634) and
* [the paper on truncated SHA512/256](https://eprint.iacr.org/2010/548.pdf).
* @module
* @deprecated
*/
/** @deprecated Use import from `noble/hashes/sha2` module */
const sha512$2 = sha512$4;
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/abstract/edwards.js
/**
* Twisted Edwards curve. The formula is: ax² + y² = 1 + dx²y².
* For design rationale of types / exports, see weierstrass module documentation.
* Untwisted Edwards curves exist, but they aren't used in real-world protocols.
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$6 = BigInt(0);
const _1n$7 = BigInt(1);
const _2n$5 = BigInt(2);
const _8n$2 = BigInt(8);
function isEdValidXY(Fp, CURVE, x, y) {
	const x2 = Fp.sqr(x);
	const y2 = Fp.sqr(y);
	const left = Fp.add(Fp.mul(CURVE.a, x2), y2);
	const right = Fp.add(Fp.ONE, Fp.mul(CURVE.d, Fp.mul(x2, y2)));
	return Fp.eql(left, right);
}
function edwards(params, extraOpts = {}) {
	const validated = _createCurveFields("edwards", params, extraOpts, extraOpts.FpFnLE);
	const { Fp, Fn } = validated;
	let CURVE = validated.CURVE;
	const { h: cofactor } = CURVE;
	_validateObject(extraOpts, {}, { uvRatio: "function" });
	const MASK = _2n$5 << BigInt(Fn.BYTES * 8) - _1n$7;
	const modP = (n) => Fp.create(n);
	const uvRatio = extraOpts.uvRatio || ((u, v) => {
		try {
			return {
				isValid: true,
				value: Fp.sqrt(Fp.div(u, v))
			};
		} catch (e) {
			return {
				isValid: false,
				value: _0n$6
			};
		}
	});
	if (!isEdValidXY(Fp, CURVE, CURVE.Gx, CURVE.Gy)) throw new Error("bad curve params: generator point");
	/**
	* Asserts coordinate is valid: 0 <= n < MASK.
	* Coordinates >= Fp.ORDER are allowed for zip215.
	*/
	function acoord(title, n, banZero = false) {
		const min = banZero ? _1n$7 : _0n$6;
		aInRange("coordinate " + title, n, min, MASK);
		return n;
	}
	function aextpoint(other) {
		if (!(other instanceof Point)) throw new Error("ExtendedPoint expected");
	}
	const toAffineMemo = memoized((p, iz) => {
		const { X, Y, Z } = p;
		const is0 = p.is0();
		if (iz == null) iz = is0 ? _8n$2 : Fp.inv(Z);
		const x = modP(X * iz);
		const y = modP(Y * iz);
		const zz = Fp.mul(Z, iz);
		if (is0) return {
			x: _0n$6,
			y: _1n$7
		};
		if (zz !== _1n$7) throw new Error("invZ was invalid");
		return {
			x,
			y
		};
	});
	const assertValidMemo = memoized((p) => {
		const { a, d } = CURVE;
		if (p.is0()) throw new Error("bad point: ZERO");
		const { X, Y, Z, T } = p;
		const X2 = modP(X * X);
		const Y2 = modP(Y * Y);
		const Z2 = modP(Z * Z);
		const Z4 = modP(Z2 * Z2);
		const aX2 = modP(X2 * a);
		if (modP(Z2 * modP(aX2 + Y2)) !== modP(Z4 + modP(d * modP(X2 * Y2)))) throw new Error("bad point: equation left != right (1)");
		if (modP(X * Y) !== modP(Z * T)) throw new Error("bad point: equation left != right (2)");
		return true;
	});
	class Point {
		constructor(X, Y, Z, T) {
			this.X = acoord("x", X);
			this.Y = acoord("y", Y);
			this.Z = acoord("z", Z, true);
			this.T = acoord("t", T);
			Object.freeze(this);
		}
		static CURVE() {
			return CURVE;
		}
		static fromAffine(p) {
			if (p instanceof Point) throw new Error("extended point not allowed");
			const { x, y } = p || {};
			acoord("x", x);
			acoord("y", y);
			return new Point(x, y, _1n$7, modP(x * y));
		}
		static fromBytes(bytes, zip215 = false) {
			const len = Fp.BYTES;
			const { a, d } = CURVE;
			bytes = copyBytes$1(_abytes2(bytes, len, "point"));
			_abool2(zip215, "zip215");
			const normed = copyBytes$1(bytes);
			const lastByte = bytes[len - 1];
			normed[len - 1] = lastByte & -129;
			const y = bytesToNumberLE$1(normed);
			const max = zip215 ? MASK : Fp.ORDER;
			aInRange("point.y", y, _0n$6, max);
			const y2 = modP(y * y);
			const u = modP(y2 - _1n$7);
			const v = modP(d * y2 - a);
			let { isValid, value: x } = uvRatio(u, v);
			if (!isValid) throw new Error("bad point: invalid y coordinate");
			const isXOdd = (x & _1n$7) === _1n$7;
			const isLastByteOdd = (lastByte & 128) !== 0;
			if (!zip215 && x === _0n$6 && isLastByteOdd) throw new Error("bad point: x=0 and x_0=1");
			if (isLastByteOdd !== isXOdd) x = modP(-x);
			return Point.fromAffine({
				x,
				y
			});
		}
		static fromHex(bytes, zip215 = false) {
			return Point.fromBytes(ensureBytes$1("point", bytes), zip215);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		precompute(windowSize = 8, isLazy = true) {
			wnaf.createCache(this, windowSize);
			if (!isLazy) this.multiply(_2n$5);
			return this;
		}
		assertValidity() {
			assertValidMemo(this);
		}
		equals(other) {
			aextpoint(other);
			const { X: X1, Y: Y1, Z: Z1 } = this;
			const { X: X2, Y: Y2, Z: Z2 } = other;
			const X1Z2 = modP(X1 * Z2);
			const X2Z1 = modP(X2 * Z1);
			const Y1Z2 = modP(Y1 * Z2);
			const Y2Z1 = modP(Y2 * Z1);
			return X1Z2 === X2Z1 && Y1Z2 === Y2Z1;
		}
		is0() {
			return this.equals(Point.ZERO);
		}
		negate() {
			return new Point(modP(-this.X), this.Y, this.Z, modP(-this.T));
		}
		double() {
			const { a } = CURVE;
			const { X: X1, Y: Y1, Z: Z1 } = this;
			const A = modP(X1 * X1);
			const B = modP(Y1 * Y1);
			const C = modP(_2n$5 * modP(Z1 * Z1));
			const D = modP(a * A);
			const x1y1 = X1 + Y1;
			const E = modP(modP(x1y1 * x1y1) - A - B);
			const G = D + B;
			const F = G - C;
			const H = D - B;
			const X3 = modP(E * F);
			const Y3 = modP(G * H);
			const T3 = modP(E * H);
			const Z3 = modP(F * G);
			return new Point(X3, Y3, Z3, T3);
		}
		add(other) {
			aextpoint(other);
			const { a, d } = CURVE;
			const { X: X1, Y: Y1, Z: Z1, T: T1 } = this;
			const { X: X2, Y: Y2, Z: Z2, T: T2 } = other;
			const A = modP(X1 * X2);
			const B = modP(Y1 * Y2);
			const C = modP(T1 * d * T2);
			const D = modP(Z1 * Z2);
			const E = modP((X1 + Y1) * (X2 + Y2) - A - B);
			const F = D - C;
			const G = D + C;
			const H = modP(B - a * A);
			const X3 = modP(E * F);
			const Y3 = modP(G * H);
			const T3 = modP(E * H);
			const Z3 = modP(F * G);
			return new Point(X3, Y3, Z3, T3);
		}
		subtract(other) {
			return this.add(other.negate());
		}
		multiply(scalar) {
			if (!Fn.isValidNot0(scalar)) throw new Error("invalid scalar: expected 1 <= sc < curve.n");
			const { p, f } = wnaf.cached(this, scalar, (p) => normalizeZ(Point, p));
			return normalizeZ(Point, [p, f])[0];
		}
		multiplyUnsafe(scalar, acc = Point.ZERO) {
			if (!Fn.isValid(scalar)) throw new Error("invalid scalar: expected 0 <= sc < curve.n");
			if (scalar === _0n$6) return Point.ZERO;
			if (this.is0() || scalar === _1n$7) return this;
			return wnaf.unsafe(this, scalar, (p) => normalizeZ(Point, p), acc);
		}
		isSmallOrder() {
			return this.multiplyUnsafe(cofactor).is0();
		}
		isTorsionFree() {
			return wnaf.unsafe(this, CURVE.n).is0();
		}
		toAffine(invertedZ) {
			return toAffineMemo(this, invertedZ);
		}
		clearCofactor() {
			if (cofactor === _1n$7) return this;
			return this.multiplyUnsafe(cofactor);
		}
		toBytes() {
			const { x, y } = this.toAffine();
			const bytes = Fp.toBytes(y);
			bytes[bytes.length - 1] |= x & _1n$7 ? 128 : 0;
			return bytes;
		}
		toHex() {
			return bytesToHex$1(this.toBytes());
		}
		toString() {
			return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
		}
		get ex() {
			return this.X;
		}
		get ey() {
			return this.Y;
		}
		get ez() {
			return this.Z;
		}
		get et() {
			return this.T;
		}
		static normalizeZ(points) {
			return normalizeZ(Point, points);
		}
		static msm(points, scalars) {
			return pippenger(Point, Fn, points, scalars);
		}
		_setWindowSize(windowSize) {
			this.precompute(windowSize);
		}
		toRawBytes() {
			return this.toBytes();
		}
	}
	Point.BASE = new Point(CURVE.Gx, CURVE.Gy, _1n$7, modP(CURVE.Gx * CURVE.Gy));
	Point.ZERO = new Point(_0n$6, _1n$7, _1n$7, _0n$6);
	Point.Fp = Fp;
	Point.Fn = Fn;
	const wnaf = new wNAF$1(Point, Fn.BITS);
	Point.BASE.precompute(8);
	return Point;
}
/**
* Base class for prime-order points like Ristretto255 and Decaf448.
* These points eliminate cofactor issues by representing equivalence classes
* of Edwards curve points.
*/
var PrimeEdwardsPoint = class {
	constructor(ep) {
		this.ep = ep;
	}
	static fromBytes(_bytes) {
		notImplemented();
	}
	static fromHex(_hex) {
		notImplemented();
	}
	get x() {
		return this.toAffine().x;
	}
	get y() {
		return this.toAffine().y;
	}
	clearCofactor() {
		return this;
	}
	assertValidity() {
		this.ep.assertValidity();
	}
	toAffine(invertedZ) {
		return this.ep.toAffine(invertedZ);
	}
	toHex() {
		return bytesToHex$1(this.toBytes());
	}
	toString() {
		return this.toHex();
	}
	isTorsionFree() {
		return true;
	}
	isSmallOrder() {
		return false;
	}
	add(other) {
		this.assertSame(other);
		return this.init(this.ep.add(other.ep));
	}
	subtract(other) {
		this.assertSame(other);
		return this.init(this.ep.subtract(other.ep));
	}
	multiply(scalar) {
		return this.init(this.ep.multiply(scalar));
	}
	multiplyUnsafe(scalar) {
		return this.init(this.ep.multiplyUnsafe(scalar));
	}
	double() {
		return this.init(this.ep.double());
	}
	negate() {
		return this.init(this.ep.negate());
	}
	precompute(windowSize, isLazy) {
		return this.init(this.ep.precompute(windowSize, isLazy));
	}
	/** @deprecated use `toBytes` */
	toRawBytes() {
		return this.toBytes();
	}
};
/**
* Initializes EdDSA signatures over given Edwards curve.
*/
function eddsa(Point, cHash, eddsaOpts = {}) {
	if (typeof cHash !== "function") throw new Error("\"hash\" function param is required");
	_validateObject(eddsaOpts, {}, {
		adjustScalarBytes: "function",
		randomBytes: "function",
		domain: "function",
		prehash: "function",
		mapToCurve: "function"
	});
	const { prehash } = eddsaOpts;
	const { BASE, Fp, Fn } = Point;
	const randomBytes = eddsaOpts.randomBytes || randomBytes$3;
	const adjustScalarBytes = eddsaOpts.adjustScalarBytes || ((bytes) => bytes);
	const domain = eddsaOpts.domain || ((data, ctx, phflag) => {
		_abool2(phflag, "phflag");
		if (ctx.length || phflag) throw new Error("Contexts/pre-hash are not supported");
		return data;
	});
	function modN_LE(hash) {
		return Fn.create(bytesToNumberLE$1(hash));
	}
	function getPrivateScalar(key) {
		const len = lengths.secretKey;
		key = ensureBytes$1("private key", key, len);
		const hashed = ensureBytes$1("hashed private key", cHash(key), 2 * len);
		const head = adjustScalarBytes(hashed.slice(0, len));
		return {
			head,
			prefix: hashed.slice(len, 2 * len),
			scalar: modN_LE(head)
		};
	}
	/** Convenience method that creates public key from scalar. RFC8032 5.1.5 */
	function getExtendedPublicKey(secretKey) {
		const { head, prefix, scalar } = getPrivateScalar(secretKey);
		const point = BASE.multiply(scalar);
		return {
			head,
			prefix,
			scalar,
			point,
			pointBytes: point.toBytes()
		};
	}
	/** Calculates EdDSA pub key. RFC8032 5.1.5. */
	function getPublicKey(secretKey) {
		return getExtendedPublicKey(secretKey).pointBytes;
	}
	function hashDomainToScalar(context = Uint8Array.of(), ...msgs) {
		const msg = concatBytes$2(...msgs);
		return modN_LE(cHash(domain(msg, ensureBytes$1("context", context), !!prehash)));
	}
	/** Signs message with privateKey. RFC8032 5.1.6 */
	function sign(msg, secretKey, options = {}) {
		msg = ensureBytes$1("message", msg);
		if (prehash) msg = prehash(msg);
		const { prefix, scalar, pointBytes } = getExtendedPublicKey(secretKey);
		const r = hashDomainToScalar(options.context, prefix, msg);
		const R = BASE.multiply(r).toBytes();
		const k = hashDomainToScalar(options.context, R, pointBytes, msg);
		const s = Fn.create(r + k * scalar);
		if (!Fn.isValid(s)) throw new Error("sign failed: invalid s");
		return _abytes2(concatBytes$2(R, Fn.toBytes(s)), lengths.signature, "result");
	}
	const verifyOpts = { zip215: true };
	/**
	* Verifies EdDSA signature against message and public key. RFC8032 5.1.7.
	* An extended group equation is checked.
	*/
	function verify(sig, msg, publicKey, options = verifyOpts) {
		const { context, zip215 } = options;
		const len = lengths.signature;
		sig = ensureBytes$1("signature", sig, len);
		msg = ensureBytes$1("message", msg);
		publicKey = ensureBytes$1("publicKey", publicKey, lengths.publicKey);
		if (zip215 !== void 0) _abool2(zip215, "zip215");
		if (prehash) msg = prehash(msg);
		const mid = len / 2;
		const r = sig.subarray(0, mid);
		const s = bytesToNumberLE$1(sig.subarray(mid, len));
		let A, R, SB;
		try {
			A = Point.fromBytes(publicKey, zip215);
			R = Point.fromBytes(r, zip215);
			SB = BASE.multiplyUnsafe(s);
		} catch (error) {
			return false;
		}
		if (!zip215 && A.isSmallOrder()) return false;
		const k = hashDomainToScalar(context, R.toBytes(), A.toBytes(), msg);
		return R.add(A.multiplyUnsafe(k)).subtract(SB).clearCofactor().is0();
	}
	const _size = Fp.BYTES;
	const lengths = {
		secretKey: _size,
		publicKey: _size,
		signature: 2 * _size,
		seed: _size
	};
	function randomSecretKey(seed = randomBytes(lengths.seed)) {
		return _abytes2(seed, lengths.seed, "seed");
	}
	function keygen(seed) {
		const secretKey = utils.randomSecretKey(seed);
		return {
			secretKey,
			publicKey: getPublicKey(secretKey)
		};
	}
	function isValidSecretKey(key) {
		return isBytes$1(key) && key.length === Fn.BYTES;
	}
	function isValidPublicKey(key, zip215) {
		try {
			return !!Point.fromBytes(key, zip215);
		} catch (error) {
			return false;
		}
	}
	const utils = {
		getExtendedPublicKey,
		randomSecretKey,
		isValidSecretKey,
		isValidPublicKey,
		/**
		* Converts ed public key to x public key. Uses formula:
		* - ed25519:
		*   - `(u, v) = ((1+y)/(1-y), sqrt(-486664)*u/x)`
		*   - `(x, y) = (sqrt(-486664)*u/v, (u-1)/(u+1))`
		* - ed448:
		*   - `(u, v) = ((y-1)/(y+1), sqrt(156324)*u/x)`
		*   - `(x, y) = (sqrt(156324)*u/v, (1+u)/(1-u))`
		*/
		toMontgomery(publicKey) {
			const { y } = Point.fromBytes(publicKey);
			const size = lengths.publicKey;
			const is25519 = size === 32;
			if (!is25519 && size !== 57) throw new Error("only defined for 25519 and 448");
			const u = is25519 ? Fp.div(_1n$7 + y, _1n$7 - y) : Fp.div(y - _1n$7, y + _1n$7);
			return Fp.toBytes(u);
		},
		toMontgomerySecret(secretKey) {
			const size = lengths.secretKey;
			_abytes2(secretKey, size);
			const hashed = cHash(secretKey.subarray(0, size));
			return adjustScalarBytes(hashed).subarray(0, size);
		},
		/** @deprecated */
		randomPrivateKey: randomSecretKey,
		/** @deprecated */
		precompute(windowSize = 8, point = Point.BASE) {
			return point.precompute(windowSize, false);
		}
	};
	return Object.freeze({
		keygen,
		getPublicKey,
		sign,
		verify,
		utils,
		Point,
		lengths
	});
}
function _eddsa_legacy_opts_to_new(c) {
	const CURVE = {
		a: c.a,
		d: c.d,
		p: c.Fp.ORDER,
		n: c.n,
		h: c.h,
		Gx: c.Gx,
		Gy: c.Gy
	};
	const curveOpts = {
		Fp: c.Fp,
		Fn: Field$1(CURVE.n, c.nBitLength, true),
		uvRatio: c.uvRatio
	};
	const eddsaOpts = {
		randomBytes: c.randomBytes,
		adjustScalarBytes: c.adjustScalarBytes,
		domain: c.domain,
		prehash: c.prehash,
		mapToCurve: c.mapToCurve
	};
	return {
		CURVE,
		curveOpts,
		hash: c.hash,
		eddsaOpts
	};
}
function _eddsa_new_output_to_legacy(c, eddsa) {
	const Point = eddsa.Point;
	return Object.assign({}, eddsa, {
		ExtendedPoint: Point,
		CURVE: c,
		nBitLength: Point.Fn.BITS,
		nByteLength: Point.Fn.BYTES
	});
}
function twistedEdwards(c) {
	const { CURVE, curveOpts, hash, eddsaOpts } = _eddsa_legacy_opts_to_new(c);
	return _eddsa_new_output_to_legacy(c, eddsa(edwards(CURVE, curveOpts), hash, eddsaOpts));
}
// node_modules/.pnpm/@noble+curves@1.9.7/node_modules/@noble/curves/esm/ed25519.js
/**
* ed25519 Twisted Edwards curve with following addons:
* - X25519 ECDH
* - Ristretto cofactor elimination
* - Elligator hash-to-group / point indistinguishability
* @module
*/
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$5 = /* @__PURE__ */ BigInt(0);
const _1n$6 = BigInt(1);
const _2n$4 = BigInt(2);
const _5n$1 = BigInt(5);
const _8n$1 = BigInt(8);
const ed25519_CURVE_p = BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed");
const ed25519_CURVE = /* @__PURE__ */ (() => ({
	p: ed25519_CURVE_p,
	n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
	h: _8n$1,
	a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
	d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
	Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
	Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
}))();
function ed25519_pow_2_252_3(x) {
	const _10n = BigInt(10), _20n = BigInt(20), _40n = BigInt(40), _80n = BigInt(80);
	const P = ed25519_CURVE_p;
	const b2 = x * x % P * x % P;
	const b5 = pow2$1(pow2$1(b2, _2n$4, P) * b2 % P, _1n$6, P) * x % P;
	const b10 = pow2$1(b5, _5n$1, P) * b5 % P;
	const b20 = pow2$1(b10, _10n, P) * b10 % P;
	const b40 = pow2$1(b20, _20n, P) * b20 % P;
	const b80 = pow2$1(b40, _40n, P) * b40 % P;
	return {
		pow_p_5_8: pow2$1(pow2$1(pow2$1(pow2$1(b80, _80n, P) * b80 % P, _80n, P) * b80 % P, _10n, P) * b10 % P, _2n$4, P) * x % P,
		b2
	};
}
function adjustScalarBytes(bytes) {
	bytes[0] &= 248;
	bytes[31] &= 127;
	bytes[31] |= 64;
	return bytes;
}
const ED25519_SQRT_M1 = /* @__PURE__ */ BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752");
function uvRatio(u, v) {
	const P = ed25519_CURVE_p;
	const v3 = mod$1(v * v * v, P);
	const pow = ed25519_pow_2_252_3(u * mod$1(v3 * v3 * v, P)).pow_p_5_8;
	let x = mod$1(u * v3 * pow, P);
	const vx2 = mod$1(v * x * x, P);
	const root1 = x;
	const root2 = mod$1(x * ED25519_SQRT_M1, P);
	const useRoot1 = vx2 === u;
	const useRoot2 = vx2 === mod$1(-u, P);
	const noRoot = vx2 === mod$1(-u * ED25519_SQRT_M1, P);
	if (useRoot1) x = root1;
	if (useRoot2 || noRoot) x = root2;
	if (isNegativeLE(x, P)) x = mod$1(-x, P);
	return {
		isValid: useRoot1 || useRoot2,
		value: x
	};
}
const Fp$1 = /* @__PURE__ */ (() => Field$1(ed25519_CURVE.p, { isLE: true }))();
const Fn = /* @__PURE__ */ (() => Field$1(ed25519_CURVE.n, { isLE: true }))();
const ed25519Defaults = /* @__PURE__ */ (() => ({
	...ed25519_CURVE,
	Fp: Fp$1,
	hash: sha512$3,
	adjustScalarBytes,
	uvRatio
}))();
/**
* ed25519 curve with EdDSA signatures.
* @example
* import { ed25519 } from '@noble/curves/ed25519';
* const { secretKey, publicKey } = ed25519.keygen();
* const msg = new TextEncoder().encode('hello');
* const sig = ed25519.sign(msg, priv);
* ed25519.verify(sig, msg, pub); // Default mode: follows ZIP215
* ed25519.verify(sig, msg, pub, { zip215: false }); // RFC8032 / FIPS 186-5
*/
const ed25519 = /* @__PURE__ */ (() => twistedEdwards(ed25519Defaults))();
const SQRT_M1 = ED25519_SQRT_M1;
const SQRT_AD_MINUS_ONE = /* @__PURE__ */ BigInt("25063068953384623474111414158702152701244531502492656460079210482610430750235");
const INVSQRT_A_MINUS_D = /* @__PURE__ */ BigInt("54469307008909316920995813868745141605393597292927456921205312896311721017578");
const ONE_MINUS_D_SQ = /* @__PURE__ */ BigInt("1159843021668779879193775521855586647937357759715417654439879720876111806838");
const D_MINUS_ONE_SQ = /* @__PURE__ */ BigInt("40440834346308536858101042469323190826248399146238708352240133220865137265952");
const invertSqrt = (number) => uvRatio(_1n$6, number);
const MAX_255B = /* @__PURE__ */ BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
const bytes255ToNumberLE = (bytes) => ed25519.Point.Fp.create(bytesToNumberLE$1(bytes) & MAX_255B);
/**
* Computes Elligator map for Ristretto255.
* Described in [RFC9380](https://www.rfc-editor.org/rfc/rfc9380#appendix-B) and on
* the [website](https://ristretto.group/formulas/elligator.html).
*/
function calcElligatorRistrettoMap(r0) {
	const { d } = ed25519_CURVE;
	const P = ed25519_CURVE_p;
	const mod = (n) => Fp$1.create(n);
	const r = mod(SQRT_M1 * r0 * r0);
	const Ns = mod((r + _1n$6) * ONE_MINUS_D_SQ);
	let c = BigInt(-1);
	const D = mod((c - d * r) * mod(r + d));
	let { isValid: Ns_D_is_sq, value: s } = uvRatio(Ns, D);
	let s_ = mod(s * r0);
	if (!isNegativeLE(s_, P)) s_ = mod(-s_);
	if (!Ns_D_is_sq) s = s_;
	if (!Ns_D_is_sq) c = r;
	const Nt = mod(c * (r - _1n$6) * D_MINUS_ONE_SQ - D);
	const s2 = s * s;
	const W0 = mod((s + s) * D);
	const W1 = mod(Nt * SQRT_AD_MINUS_ONE);
	const W2 = mod(_1n$6 - s2);
	const W3 = mod(_1n$6 + s2);
	return new ed25519.Point(mod(W0 * W3), mod(W2 * W1), mod(W1 * W3), mod(W0 * W2));
}
function ristretto255_map(bytes) {
	abytes$1(bytes, 64);
	const R1 = calcElligatorRistrettoMap(bytes255ToNumberLE(bytes.subarray(0, 32)));
	const R2 = calcElligatorRistrettoMap(bytes255ToNumberLE(bytes.subarray(32, 64)));
	return new _RistrettoPoint(R1.add(R2));
}
/**
* Wrapper over Edwards Point for ristretto255.
*
* Each ed25519/ExtendedPoint has 8 different equivalent points. This can be
* a source of bugs for protocols like ring signatures. Ristretto was created to solve this.
* Ristretto point operates in X:Y:Z:T extended coordinates like ExtendedPoint,
* but it should work in its own namespace: do not combine those two.
* See [RFC9496](https://www.rfc-editor.org/rfc/rfc9496).
*/
var _RistrettoPoint = class _RistrettoPoint extends PrimeEdwardsPoint {
	constructor(ep) {
		super(ep);
	}
	static fromAffine(ap) {
		return new _RistrettoPoint(ed25519.Point.fromAffine(ap));
	}
	assertSame(other) {
		if (!(other instanceof _RistrettoPoint)) throw new Error("RistrettoPoint expected");
	}
	init(ep) {
		return new _RistrettoPoint(ep);
	}
	/** @deprecated use `import { ristretto255_hasher } from '@noble/curves/ed25519.js';` */
	static hashToCurve(hex) {
		return ristretto255_map(ensureBytes$1("ristrettoHash", hex, 64));
	}
	static fromBytes(bytes) {
		abytes$1(bytes, 32);
		const { a, d } = ed25519_CURVE;
		const P = ed25519_CURVE_p;
		const mod = (n) => Fp$1.create(n);
		const s = bytes255ToNumberLE(bytes);
		if (!equalBytes$2(Fp$1.toBytes(s), bytes) || isNegativeLE(s, P)) throw new Error("invalid ristretto255 encoding 1");
		const s2 = mod(s * s);
		const u1 = mod(_1n$6 + a * s2);
		const u2 = mod(_1n$6 - a * s2);
		const u1_2 = mod(u1 * u1);
		const u2_2 = mod(u2 * u2);
		const v = mod(a * d * u1_2 - u2_2);
		const { isValid, value: I } = invertSqrt(mod(v * u2_2));
		const Dx = mod(I * u2);
		const Dy = mod(I * Dx * v);
		let x = mod((s + s) * Dx);
		if (isNegativeLE(x, P)) x = mod(-x);
		const y = mod(u1 * Dy);
		const t = mod(x * y);
		if (!isValid || isNegativeLE(t, P) || y === _0n$5) throw new Error("invalid ristretto255 encoding 2");
		return new _RistrettoPoint(new ed25519.Point(x, y, _1n$6, t));
	}
	/**
	* Converts ristretto-encoded string to ristretto point.
	* Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-decode).
	* @param hex Ristretto-encoded 32 bytes. Not every 32-byte string is valid ristretto encoding
	*/
	static fromHex(hex) {
		return _RistrettoPoint.fromBytes(ensureBytes$1("ristrettoHex", hex, 32));
	}
	static msm(points, scalars) {
		return pippenger(_RistrettoPoint, ed25519.Point.Fn, points, scalars);
	}
	/**
	* Encodes ristretto point to Uint8Array.
	* Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-encode).
	*/
	toBytes() {
		let { X, Y, Z, T } = this.ep;
		const P = ed25519_CURVE_p;
		const mod = (n) => Fp$1.create(n);
		const u1 = mod(mod(Z + Y) * mod(Z - Y));
		const u2 = mod(X * Y);
		const u2sq = mod(u2 * u2);
		const { value: invsqrt } = invertSqrt(mod(u1 * u2sq));
		const D1 = mod(invsqrt * u1);
		const D2 = mod(invsqrt * u2);
		const zInv = mod(D1 * D2 * T);
		let D;
		if (isNegativeLE(T * zInv, P)) {
			let _x = mod(Y * SQRT_M1);
			let _y = mod(X * SQRT_M1);
			X = _x;
			Y = _y;
			D = mod(D1 * INVSQRT_A_MINUS_D);
		} else D = D2;
		if (isNegativeLE(X * zInv, P)) Y = mod(-Y);
		let s = mod((Z - Y) * D);
		if (isNegativeLE(s, P)) s = mod(-s);
		return Fp$1.toBytes(s);
	}
	/**
	* Compares two Ristretto points.
	* Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-equals).
	*/
	equals(other) {
		this.assertSame(other);
		const { X: X1, Y: Y1 } = this.ep;
		const { X: X2, Y: Y2 } = other.ep;
		const mod = (n) => Fp$1.create(n);
		const one = mod(X1 * Y2) === mod(Y1 * X2);
		const two = mod(Y1 * Y2) === mod(X1 * X2);
		return one || two;
	}
	is0() {
		return this.equals(_RistrettoPoint.ZERO);
	}
};
_RistrettoPoint.BASE = /* @__PURE__ */ (() => new _RistrettoPoint(ed25519.Point.BASE))();
_RistrettoPoint.ZERO = /* @__PURE__ */ (() => new _RistrettoPoint(ed25519.Point.ZERO))();
_RistrettoPoint.Fp = /* @__PURE__ */ (() => Fp$1)();
_RistrettoPoint.Fn = /* @__PURE__ */ (() => Fn)();
// src/keybox/slip0010.js
const HARDENED = 0x80000000;
function ser32(i) {
	const b = /* @__PURE__ */ new Uint8Array(4);
	new DataView(b.buffer).setUint32(0, i, false);
	return b;
}
function parsePath(path) {
	const m = path.match(/^m(\/.*)?$/);
	if (!m) throw new Error(`path must start with m: ${path}`);
	return (m[1] ?? "/").split("/").filter(Boolean).map((seg) => {
		const hardened = seg.endsWith("'") || seg.endsWith("h") || seg.endsWith("H");
		const n = parseInt(seg, 10);
		if (!Number.isInteger(n) || n < 0 || n >= HARDENED) throw new Error(`bad segment ${seg}`);
		return hardened ? n + HARDENED : n;
	});
}
var Slip0010Node = class Slip0010Node {
	constructor(priv, chainCode) {
		this.privateKey = priv;
		this.chainCode = chainCode;
	}
	get publicKey() {
		return ed25519.getPublicKey(this.privateKey);
	}
	child(i) {
		const data = /* @__PURE__ */ new Uint8Array(37);
		data.set([0], 0);
		data.set(this.privateKey, 1);
		data.set(ser32(i), 33);
		const I = hmac$2(sha512$2, this.chainCode, data);
		return new Slip0010Node(I.slice(0, 32), I.slice(32));
	}
	derive(path) {
		return parsePath(path).reduce((n, i) => n.child(i), this);
	}
};
function getEd25519HDKey(seed) {
	const I = hmac$2(sha512$2, new TextEncoder().encode("ed25519 seed"), seed);
	return new Slip0010Node(I.slice(0, 32), I.slice(32));
}
// src/keybox/index.js
/** A BIP39 mnemonic held privately; only subkeys escape. */
var Keybox = class {
	#seed;
	/** @param {string} mnemonic BIP39 phrase (validated by the caller). */
	constructor(mnemonic, passphrase = "") {
		this.#seed = mnemonicToSeedSync(mnemonic, passphrase);
	}
	/**
	* Derive a subkey at a BIP32/SLIP-0010 path. curve: "secp256k1" (BIP32,
	* default) or "ed25519" (SLIP-0010, e.g. Monero/Solana).
	* @returns {SubkeyHandle}
	*/
	derive(path, curve = "secp256k1") {
		if (curve === "ed25519") {
			const k = getEd25519HDKey(this.#seed).derive(path);
			return new SubkeyHandle(k.privateKey, k.publicKey, path, "ed25519");
		}
		const k = HDKey.fromMasterSeed(this.#seed).derive(path);
		return new SubkeyHandle(k.privateKey, k.publicKey, path, "secp256k1");
	}
};
/** Object capability over one derived key. The root never escapes. */
var SubkeyHandle = class {
	#priv;
	constructor(priv, pub, path, curve) {
		this.#priv = priv;
		this.publicKey = pub;
		this.path = path;
		this.curve = curve;
	}
	/** Sign a 32-byte digest with this subkey's scheme (module-supplied signer). */
	sign(digest, signer) {
		if (!signer) throw new Error("a curve-specific signer is required");
		return signer(this.#priv, digest);
	}
	/** Raw private key — modules need it to drive chain libraries. Cap-gated. */
	get privateKey() {
		return this.#priv;
	}
};
// node_modules/.pnpm/@noble+hashes@1.8.2/node_modules/@noble/hashes/esm/scrypt.js
/**
* RFC 7914 Scrypt KDF. Can be used to create a key from password and salt.
* @module
*/
function XorAndSalsa$1(prev, pi, input, ii, out, oi) {
	let y00 = prev[pi++] ^ input[ii++], y01 = prev[pi++] ^ input[ii++];
	let y02 = prev[pi++] ^ input[ii++], y03 = prev[pi++] ^ input[ii++];
	let y04 = prev[pi++] ^ input[ii++], y05 = prev[pi++] ^ input[ii++];
	let y06 = prev[pi++] ^ input[ii++], y07 = prev[pi++] ^ input[ii++];
	let y08 = prev[pi++] ^ input[ii++], y09 = prev[pi++] ^ input[ii++];
	let y10 = prev[pi++] ^ input[ii++], y11 = prev[pi++] ^ input[ii++];
	let y12 = prev[pi++] ^ input[ii++], y13 = prev[pi++] ^ input[ii++];
	let y14 = prev[pi++] ^ input[ii++], y15 = prev[pi++] ^ input[ii++];
	let x00 = y00, x01 = y01, x02 = y02, x03 = y03, x04 = y04, x05 = y05, x06 = y06, x07 = y07, x08 = y08, x09 = y09, x10 = y10, x11 = y11, x12 = y12, x13 = y13, x14 = y14, x15 = y15;
	for (let i = 0; i < 8; i += 2) {
		x04 ^= rotl$3(x00 + x12 | 0, 7);
		x08 ^= rotl$3(x04 + x00 | 0, 9);
		x12 ^= rotl$3(x08 + x04 | 0, 13);
		x00 ^= rotl$3(x12 + x08 | 0, 18);
		x09 ^= rotl$3(x05 + x01 | 0, 7);
		x13 ^= rotl$3(x09 + x05 | 0, 9);
		x01 ^= rotl$3(x13 + x09 | 0, 13);
		x05 ^= rotl$3(x01 + x13 | 0, 18);
		x14 ^= rotl$3(x10 + x06 | 0, 7);
		x02 ^= rotl$3(x14 + x10 | 0, 9);
		x06 ^= rotl$3(x02 + x14 | 0, 13);
		x10 ^= rotl$3(x06 + x02 | 0, 18);
		x03 ^= rotl$3(x15 + x11 | 0, 7);
		x07 ^= rotl$3(x03 + x15 | 0, 9);
		x11 ^= rotl$3(x07 + x03 | 0, 13);
		x15 ^= rotl$3(x11 + x07 | 0, 18);
		x01 ^= rotl$3(x00 + x03 | 0, 7);
		x02 ^= rotl$3(x01 + x00 | 0, 9);
		x03 ^= rotl$3(x02 + x01 | 0, 13);
		x00 ^= rotl$3(x03 + x02 | 0, 18);
		x06 ^= rotl$3(x05 + x04 | 0, 7);
		x07 ^= rotl$3(x06 + x05 | 0, 9);
		x04 ^= rotl$3(x07 + x06 | 0, 13);
		x05 ^= rotl$3(x04 + x07 | 0, 18);
		x11 ^= rotl$3(x10 + x09 | 0, 7);
		x08 ^= rotl$3(x11 + x10 | 0, 9);
		x09 ^= rotl$3(x08 + x11 | 0, 13);
		x10 ^= rotl$3(x09 + x08 | 0, 18);
		x12 ^= rotl$3(x15 + x14 | 0, 7);
		x13 ^= rotl$3(x12 + x15 | 0, 9);
		x14 ^= rotl$3(x13 + x12 | 0, 13);
		x15 ^= rotl$3(x14 + x13 | 0, 18);
	}
	out[oi++] = y00 + x00 | 0;
	out[oi++] = y01 + x01 | 0;
	out[oi++] = y02 + x02 | 0;
	out[oi++] = y03 + x03 | 0;
	out[oi++] = y04 + x04 | 0;
	out[oi++] = y05 + x05 | 0;
	out[oi++] = y06 + x06 | 0;
	out[oi++] = y07 + x07 | 0;
	out[oi++] = y08 + x08 | 0;
	out[oi++] = y09 + x09 | 0;
	out[oi++] = y10 + x10 | 0;
	out[oi++] = y11 + x11 | 0;
	out[oi++] = y12 + x12 | 0;
	out[oi++] = y13 + x13 | 0;
	out[oi++] = y14 + x14 | 0;
	out[oi++] = y15 + x15 | 0;
}
function BlockMix$1(input, ii, out, oi, r) {
	let head = oi + 0;
	let tail = oi + 16 * r;
	for (let i = 0; i < 16; i++) out[tail + i] = input[ii + (2 * r - 1) * 16 + i];
	for (let i = 0; i < r; i++, head += 16, ii += 16) {
		XorAndSalsa$1(out, tail, input, ii, out, head);
		if (i > 0) tail += 16;
		XorAndSalsa$1(out, head, input, ii += 16, out, tail);
	}
}
function scryptInit$1(password, salt, _opts) {
	const { N, r, p, dkLen, asyncTick, maxmem, onProgress } = checkOpts$2({
		dkLen: 32,
		asyncTick: 10,
		maxmem: 1024 ** 3 + 1024
	}, _opts);
	anumber$3(N);
	anumber$3(r);
	anumber$3(p);
	anumber$3(dkLen);
	anumber$3(asyncTick);
	anumber$3(maxmem);
	if (onProgress !== void 0 && typeof onProgress !== "function") throw new Error("progressCb should be function");
	const blockSize = 128 * r;
	const blockSize32 = blockSize / 4;
	const pow32 = Math.pow(2, 32);
	if (N <= 1 || (N & N - 1) !== 0 || N > pow32) throw new Error("Scrypt: N must be larger than 1, a power of 2, and less than 2^32");
	if (p < 0 || p > (pow32 - 1) * 32 / blockSize) throw new Error("Scrypt: p must be a positive integer less than or equal to ((2^32 - 1) * 32) / (128 * r)");
	if (dkLen < 0 || dkLen > (pow32 - 1) * 32) throw new Error("Scrypt: dkLen should be positive integer less than or equal to (2^32 - 1) * 32");
	if (blockSize * (N + p) > maxmem) throw new Error("Scrypt: memused is bigger than maxMem. Expected 128 * r * (N + p) > maxmem of " + maxmem);
	const B = pbkdf2$2(sha256$3, password, salt, {
		c: 1,
		dkLen: blockSize * p
	});
	const B32 = u32$2(B);
	const V = u32$2(new Uint8Array(blockSize * N));
	const tmp = u32$2(new Uint8Array(blockSize));
	let blockMixCb = () => {};
	if (onProgress) {
		const totalBlockMix = 2 * N * p;
		const callbackPer = Math.max(Math.floor(totalBlockMix / 1e4), 1);
		let blockMixCnt = 0;
		blockMixCb = () => {
			blockMixCnt++;
			if (onProgress && (!(blockMixCnt % callbackPer) || blockMixCnt === totalBlockMix)) onProgress(blockMixCnt / totalBlockMix);
		};
	}
	return {
		N,
		r,
		p,
		dkLen,
		blockSize32,
		V,
		B32,
		B,
		tmp,
		blockMixCb,
		asyncTick
	};
}
function scryptOutput$1(password, dkLen, B, V, tmp) {
	const res = pbkdf2$2(sha256$3, password, B, {
		c: 1,
		dkLen
	});
	clean$2(B, V, tmp);
	return res;
}
/**
* Scrypt KDF from RFC 7914.
* @param password - pass
* @param salt - salt
* @param opts - parameters
* - `N` is cpu/mem work factor (power of 2 e.g. 2**18)
* - `r` is block size (8 is common), fine-tunes sequential memory read size and performance
* - `p` is parallelization factor (1 is common)
* - `dkLen` is output key length in bytes e.g. 32.
* - `asyncTick` - (default: 10) max time in ms for which async function can block execution
* - `maxmem` - (default: `1024 ** 3 + 1024` aka 1GB+1KB). A limit that the app could use for scrypt
* - `onProgress` - callback function that would be executed for progress report
* @returns Derived key
* @example
* scrypt('password', 'salt', { N: 2**18, r: 8, p: 1, dkLen: 32 });
*/
function scrypt$2(password, salt, opts) {
	const { N, r, p, dkLen, blockSize32, V, B32, B, tmp, blockMixCb } = scryptInit$1(password, salt, opts);
	swap32IfBE(B32);
	for (let pi = 0; pi < p; pi++) {
		const Pi = blockSize32 * pi;
		for (let i = 0; i < blockSize32; i++) V[i] = B32[Pi + i];
		for (let i = 0, pos = 0; i < N - 1; i++) {
			BlockMix$1(V, pos, V, pos += blockSize32, r);
			blockMixCb();
		}
		BlockMix$1(V, (N - 1) * blockSize32, B32, Pi, r);
		blockMixCb();
		for (let i = 0; i < N; i++) {
			const j = B32[Pi + blockSize32 - 16] % N;
			for (let k = 0; k < blockSize32; k++) tmp[k] = B32[Pi + k] ^ V[j * blockSize32 + k];
			BlockMix$1(tmp, 0, B32, Pi, r);
			blockMixCb();
		}
	}
	swap32IfBE(B32);
	return scryptOutput$1(password, dkLen, B, V, tmp);
}
// node_modules/.pnpm/@noble+ciphers@1.3.0/node_modules/@noble/ciphers/esm/utils.js
/**
* Utilities for hex, bytes, CSPRNG.
* @module
*/
/*! noble-ciphers - MIT License (c) 2023 Paul Miller (paulmillr.com) */
/** Checks if something is Uint8Array. Be careful: nodejs Buffer will return true. */
function isBytes(a) {
	return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
/** Asserts something is boolean. */
function abool(b) {
	if (typeof b !== "boolean") throw new Error(`boolean expected, not ${b}`);
}
/** Asserts something is positive integer. */
function anumber(n) {
	if (!Number.isSafeInteger(n) || n < 0) throw new Error("positive integer expected, got " + n);
}
/** Asserts something is Uint8Array. */
function abytes(b, ...lengths) {
	if (!isBytes(b)) throw new Error("Uint8Array expected");
	if (lengths.length > 0 && !lengths.includes(b.length)) throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
/** Asserts a hash instance has not been destroyed / finished */
function aexists(instance, checkFinished = true) {
	if (instance.destroyed) throw new Error("Hash instance has been destroyed");
	if (checkFinished && instance.finished) throw new Error("Hash#digest() has already been called");
}
/** Asserts output is properly-sized byte array */
function aoutput(out, instance) {
	abytes(out);
	const min = instance.outputLen;
	if (out.length < min) throw new Error("digestInto() expects output buffer of length at least " + min);
}
/** Cast u8 / u16 / u32 to u32. */
function u32$1(arr) {
	return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
/** Zeroize a byte array. Warning: JS provides no guarantees. */
function clean(...arrays) {
	for (let i = 0; i < arrays.length; i++) arrays[i].fill(0);
}
/** Create DataView of an array for easy byte-level manipulation. */
function createView$1(arr) {
	return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
/** Is current platform little-endian? Most are. Big-Endian platform: IBM */
const isLE$1 = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
/**
* Converts string to bytes using UTF8 encoding.
* @example utf8ToBytes('abc') // new Uint8Array([97, 98, 99])
*/
function utf8ToBytes$2(str) {
	if (typeof str !== "string") throw new Error("string expected");
	return new Uint8Array(new TextEncoder().encode(str));
}
/**
* Normalizes (non-hex) string or Uint8Array to Uint8Array.
* Warning: when Uint8Array is passed, it would NOT get copied.
* Keep in mind for future mutable operations.
*/
function toBytes$1(data) {
	if (typeof data === "string") data = utf8ToBytes$2(data);
	else if (isBytes(data)) data = copyBytes(data);
	else throw new Error("Uint8Array expected, got " + typeof data);
	return data;
}
function checkOpts$1(defaults, opts) {
	if (opts == null || typeof opts !== "object") throw new Error("options must be defined");
	return Object.assign(defaults, opts);
}
/** Compares 2 uint8array-s in kinda constant time. */
function equalBytes$1(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
	return diff === 0;
}
/**
* Wraps a cipher: validates args, ensures encrypt() can only be called once.
* @__NO_SIDE_EFFECTS__
*/
const wrapCipher = (params, constructor) => {
	function wrappedCipher(key, ...args) {
		abytes(key);
		if (!isLE$1) throw new Error("Non little-endian hardware is not yet supported");
		if (params.nonceLength !== void 0) {
			const nonce = args[0];
			if (!nonce) throw new Error("nonce / iv required");
			if (params.varSizeNonce) abytes(nonce);
			else abytes(nonce, params.nonceLength);
		}
		const tagl = params.tagLength;
		if (tagl && args[1] !== void 0) abytes(args[1]);
		const cipher = constructor(key, ...args);
		const checkOutput = (fnLength, output) => {
			if (output !== void 0) {
				if (fnLength !== 2) throw new Error("cipher output not supported");
				abytes(output);
			}
		};
		let called = false;
		return {
			encrypt(data, output) {
				if (called) throw new Error("cannot encrypt() twice with same key + nonce");
				called = true;
				abytes(data);
				checkOutput(cipher.encrypt.length, output);
				return cipher.encrypt(data, output);
			},
			decrypt(data, output) {
				abytes(data);
				if (tagl && data.length < tagl) throw new Error("invalid ciphertext length: smaller than tagLength=" + tagl);
				checkOutput(cipher.decrypt.length, output);
				return cipher.decrypt(data, output);
			}
		};
	}
	Object.assign(wrappedCipher, params);
	return wrappedCipher;
};
/**
* By default, returns u8a of length.
* When out is available, it checks it for validity and uses it.
*/
function getOutput(expectedLength, out, onlyAligned = true) {
	if (out === void 0) return new Uint8Array(expectedLength);
	if (out.length !== expectedLength) throw new Error("invalid output length, expected " + expectedLength + ", got: " + out.length);
	if (onlyAligned && !isAligned32$1(out)) throw new Error("invalid output, must be aligned");
	return out;
}
/** Polyfill for Safari 14. */
function setBigUint64$1(view, byteOffset, value, isLE) {
	if (typeof view.setBigUint64 === "function") return view.setBigUint64(byteOffset, value, isLE);
	const _32n = BigInt(32);
	const _u32_max = BigInt(0xffffffff);
	const wh = Number(value >> _32n & _u32_max);
	const wl = Number(value & _u32_max);
	const h = isLE ? 4 : 0;
	const l = isLE ? 0 : 4;
	view.setUint32(byteOffset + h, wh, isLE);
	view.setUint32(byteOffset + l, wl, isLE);
}
function u64Lengths(dataLength, aadLength, isLE) {
	abool(isLE);
	const num = /* @__PURE__ */ new Uint8Array(16);
	const view = createView$1(num);
	setBigUint64$1(view, 0, BigInt(aadLength), isLE);
	setBigUint64$1(view, 8, BigInt(dataLength), isLE);
	return num;
}
function isAligned32$1(bytes) {
	return bytes.byteOffset % 4 === 0;
}
function copyBytes(bytes) {
	return Uint8Array.from(bytes);
}
// node_modules/.pnpm/@noble+ciphers@1.3.0/node_modules/@noble/ciphers/esm/_arx.js
/**
* Basic utils for ARX (add-rotate-xor) salsa and chacha ciphers.

RFC8439 requires multi-step cipher stream, where
authKey starts with counter: 0, actual msg with counter: 1.

For this, we need a way to re-use nonce / counter:

const counter = new Uint8Array(4);
chacha(..., counter, ...); // counter is now 1
chacha(..., counter, ...); // counter is now 2

This is complicated:

- 32-bit counters are enough, no need for 64-bit: max ArrayBuffer size in JS is 4GB
- Original papers don't allow mutating counters
- Counter overflow is undefined [^1]
- Idea A: allow providing (nonce | counter) instead of just nonce, re-use it
- Caveat: Cannot be re-used through all cases:
- * chacha has (counter | nonce)
- * xchacha has (nonce16 | counter | nonce16)
- Idea B: separate nonce / counter and provide separate API for counter re-use
- Caveat: there are different counter sizes depending on an algorithm.
- salsa & chacha also differ in structures of key & sigma:
salsa20:      s[0] | k(4) | s[1] | nonce(2) | ctr(2) | s[2] | k(4) | s[3]
chacha:       s(4) | k(8) | ctr(1) | nonce(3)
chacha20orig: s(4) | k(8) | ctr(2) | nonce(2)
- Idea C: helper method such as `setSalsaState(key, nonce, sigma, data)`
- Caveat: we can't re-use counter array

xchacha [^2] uses the subkey and remaining 8 byte nonce with ChaCha20 as normal
(prefixed by 4 NUL bytes, since [RFC8439] specifies a 12-byte nonce).

[^1]: https://mailarchive.ietf.org/arch/msg/cfrg/gsOnTJzcbgG6OqD8Sc0GO5aR_tU/
[^2]: https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha#appendix-A.2

* @module
*/
const _utf8ToBytes = (str) => Uint8Array.from(str.split("").map((c) => c.charCodeAt(0)));
const sigma16 = _utf8ToBytes("expand 16-byte k");
const sigma32 = _utf8ToBytes("expand 32-byte k");
const sigma16_32 = u32$1(sigma16);
const sigma32_32 = u32$1(sigma32);
function rotl$2(a, b) {
	return a << b | a >>> 32 - b;
}
function isAligned32(b) {
	return b.byteOffset % 4 === 0;
}
const BLOCK_LEN = 64;
const BLOCK_LEN32 = 16;
const MAX_COUNTER = 2 ** 32 - 1;
const U32_EMPTY = /* @__PURE__ */ new Uint32Array();
function runCipher(core, sigma, key, nonce, data, output, counter, rounds) {
	const len = data.length;
	const block = new Uint8Array(BLOCK_LEN);
	const b32 = u32$1(block);
	const isAligned = isAligned32(data) && isAligned32(output);
	const d32 = isAligned ? u32$1(data) : U32_EMPTY;
	const o32 = isAligned ? u32$1(output) : U32_EMPTY;
	for (let pos = 0; pos < len; counter++) {
		core(sigma, key, nonce, b32, counter, rounds);
		if (counter >= MAX_COUNTER) throw new Error("arx: counter overflow");
		const take = Math.min(BLOCK_LEN, len - pos);
		if (isAligned && take === BLOCK_LEN) {
			const pos32 = pos / 4;
			if (pos % 4 !== 0) throw new Error("arx: invalid block position");
			for (let j = 0, posj; j < BLOCK_LEN32; j++) {
				posj = pos32 + j;
				o32[posj] = d32[posj] ^ b32[j];
			}
			pos += BLOCK_LEN;
			continue;
		}
		for (let j = 0, posj; j < take; j++) {
			posj = pos + j;
			output[posj] = data[posj] ^ block[j];
		}
		pos += take;
	}
}
/** Creates ARX-like (ChaCha, Salsa) cipher stream from core function. */
function createCipher(core, opts) {
	const { allowShortKeys, extendNonceFn, counterLength, counterRight, rounds } = checkOpts$1({
		allowShortKeys: false,
		counterLength: 8,
		counterRight: false,
		rounds: 20
	}, opts);
	if (typeof core !== "function") throw new Error("core must be a function");
	anumber(counterLength);
	anumber(rounds);
	abool(counterRight);
	abool(allowShortKeys);
	return (key, nonce, data, output, counter = 0) => {
		abytes(key);
		abytes(nonce);
		abytes(data);
		const len = data.length;
		if (output === void 0) output = new Uint8Array(len);
		abytes(output);
		anumber(counter);
		if (counter < 0 || counter >= MAX_COUNTER) throw new Error("arx: counter overflow");
		if (output.length < len) throw new Error(`arx: output (${output.length}) is shorter than data (${len})`);
		const toClean = [];
		let l = key.length;
		let k;
		let sigma;
		if (l === 32) {
			toClean.push(k = copyBytes(key));
			sigma = sigma32_32;
		} else if (l === 16 && allowShortKeys) {
			k = /* @__PURE__ */ new Uint8Array(32);
			k.set(key);
			k.set(key, 16);
			sigma = sigma16_32;
			toClean.push(k);
		} else throw new Error(`arx: invalid 32-byte key, got length=${l}`);
		if (!isAligned32(nonce)) toClean.push(nonce = copyBytes(nonce));
		const k32 = u32$1(k);
		if (extendNonceFn) {
			if (nonce.length !== 24) throw new Error(`arx: extended nonce must be 24 bytes`);
			extendNonceFn(sigma, k32, u32$1(nonce.subarray(0, 16)), k32);
			nonce = nonce.subarray(16);
		}
		const nonceNcLen = 16 - counterLength;
		if (nonceNcLen !== nonce.length) throw new Error(`arx: nonce must be ${nonceNcLen} or 16 bytes`);
		if (nonceNcLen !== 12) {
			const nc = /* @__PURE__ */ new Uint8Array(12);
			nc.set(nonce, counterRight ? 0 : 12 - nonce.length);
			nonce = nc;
			toClean.push(nonce);
		}
		const n32 = u32$1(nonce);
		runCipher(core, sigma, k32, n32, data, output, counter, rounds);
		clean(...toClean);
		return output;
	};
}
// node_modules/.pnpm/@noble+ciphers@1.3.0/node_modules/@noble/ciphers/esm/_poly1305.js
/**
* Poly1305 ([PDF](https://cr.yp.to/mac/poly1305-20050329.pdf),
* [wiki](https://en.wikipedia.org/wiki/Poly1305))
* is a fast and parallel secret-key message-authentication code suitable for
* a wide variety of applications. It was standardized in
* [RFC 8439](https://datatracker.ietf.org/doc/html/rfc8439) and is now used in TLS 1.3.
*
* Polynomial MACs are not perfect for every situation:
* they lack Random Key Robustness: the MAC can be forged, and can't be used in PAKE schemes.
* See [invisible salamanders attack](https://keymaterial.net/2020/09/07/invisible-salamanders-in-aes-gcm-siv/).
* To combat invisible salamanders, `hash(key)` can be included in ciphertext,
* however, this would violate ciphertext indistinguishability:
* an attacker would know which key was used - so `HKDF(key, i)`
* could be used instead.
*
* Check out [original website](https://cr.yp.to/mac.html).
* @module
*/
const u8to16 = (a, i) => a[i++] & 255 | (a[i++] & 255) << 8;
var Poly1305 = class {
	constructor(key) {
		this.blockLen = 16;
		this.outputLen = 16;
		this.buffer = /* @__PURE__ */ new Uint8Array(16);
		this.r = /* @__PURE__ */ new Uint16Array(10);
		this.h = /* @__PURE__ */ new Uint16Array(10);
		this.pad = /* @__PURE__ */ new Uint16Array(8);
		this.pos = 0;
		this.finished = false;
		key = toBytes$1(key);
		abytes(key, 32);
		const t0 = u8to16(key, 0);
		const t1 = u8to16(key, 2);
		const t2 = u8to16(key, 4);
		const t3 = u8to16(key, 6);
		const t4 = u8to16(key, 8);
		const t5 = u8to16(key, 10);
		const t6 = u8to16(key, 12);
		const t7 = u8to16(key, 14);
		this.r[0] = t0 & 8191;
		this.r[1] = (t0 >>> 13 | t1 << 3) & 8191;
		this.r[2] = (t1 >>> 10 | t2 << 6) & 7939;
		this.r[3] = (t2 >>> 7 | t3 << 9) & 8191;
		this.r[4] = (t3 >>> 4 | t4 << 12) & 255;
		this.r[5] = t4 >>> 1 & 8190;
		this.r[6] = (t4 >>> 14 | t5 << 2) & 8191;
		this.r[7] = (t5 >>> 11 | t6 << 5) & 8065;
		this.r[8] = (t6 >>> 8 | t7 << 8) & 8191;
		this.r[9] = t7 >>> 5 & 127;
		for (let i = 0; i < 8; i++) this.pad[i] = u8to16(key, 16 + 2 * i);
	}
	process(data, offset, isLast = false) {
		const hibit = isLast ? 0 : 2048;
		const { h, r } = this;
		const r0 = r[0];
		const r1 = r[1];
		const r2 = r[2];
		const r3 = r[3];
		const r4 = r[4];
		const r5 = r[5];
		const r6 = r[6];
		const r7 = r[7];
		const r8 = r[8];
		const r9 = r[9];
		const t0 = u8to16(data, offset + 0);
		const t1 = u8to16(data, offset + 2);
		const t2 = u8to16(data, offset + 4);
		const t3 = u8to16(data, offset + 6);
		const t4 = u8to16(data, offset + 8);
		const t5 = u8to16(data, offset + 10);
		const t6 = u8to16(data, offset + 12);
		const t7 = u8to16(data, offset + 14);
		let h0 = h[0] + (t0 & 8191);
		let h1 = h[1] + ((t0 >>> 13 | t1 << 3) & 8191);
		let h2 = h[2] + ((t1 >>> 10 | t2 << 6) & 8191);
		let h3 = h[3] + ((t2 >>> 7 | t3 << 9) & 8191);
		let h4 = h[4] + ((t3 >>> 4 | t4 << 12) & 8191);
		let h5 = h[5] + (t4 >>> 1 & 8191);
		let h6 = h[6] + ((t4 >>> 14 | t5 << 2) & 8191);
		let h7 = h[7] + ((t5 >>> 11 | t6 << 5) & 8191);
		let h8 = h[8] + ((t6 >>> 8 | t7 << 8) & 8191);
		let h9 = h[9] + (t7 >>> 5 | hibit);
		let c = 0;
		let d0 = c + h0 * r0 + h1 * (5 * r9) + h2 * (5 * r8) + h3 * (5 * r7) + h4 * (5 * r6);
		c = d0 >>> 13;
		d0 &= 8191;
		d0 += h5 * (5 * r5) + h6 * (5 * r4) + h7 * (5 * r3) + h8 * (5 * r2) + h9 * (5 * r1);
		c += d0 >>> 13;
		d0 &= 8191;
		let d1 = c + h0 * r1 + h1 * r0 + h2 * (5 * r9) + h3 * (5 * r8) + h4 * (5 * r7);
		c = d1 >>> 13;
		d1 &= 8191;
		d1 += h5 * (5 * r6) + h6 * (5 * r5) + h7 * (5 * r4) + h8 * (5 * r3) + h9 * (5 * r2);
		c += d1 >>> 13;
		d1 &= 8191;
		let d2 = c + h0 * r2 + h1 * r1 + h2 * r0 + h3 * (5 * r9) + h4 * (5 * r8);
		c = d2 >>> 13;
		d2 &= 8191;
		d2 += h5 * (5 * r7) + h6 * (5 * r6) + h7 * (5 * r5) + h8 * (5 * r4) + h9 * (5 * r3);
		c += d2 >>> 13;
		d2 &= 8191;
		let d3 = c + h0 * r3 + h1 * r2 + h2 * r1 + h3 * r0 + h4 * (5 * r9);
		c = d3 >>> 13;
		d3 &= 8191;
		d3 += h5 * (5 * r8) + h6 * (5 * r7) + h7 * (5 * r6) + h8 * (5 * r5) + h9 * (5 * r4);
		c += d3 >>> 13;
		d3 &= 8191;
		let d4 = c + h0 * r4 + h1 * r3 + h2 * r2 + h3 * r1 + h4 * r0;
		c = d4 >>> 13;
		d4 &= 8191;
		d4 += h5 * (5 * r9) + h6 * (5 * r8) + h7 * (5 * r7) + h8 * (5 * r6) + h9 * (5 * r5);
		c += d4 >>> 13;
		d4 &= 8191;
		let d5 = c + h0 * r5 + h1 * r4 + h2 * r3 + h3 * r2 + h4 * r1;
		c = d5 >>> 13;
		d5 &= 8191;
		d5 += h5 * r0 + h6 * (5 * r9) + h7 * (5 * r8) + h8 * (5 * r7) + h9 * (5 * r6);
		c += d5 >>> 13;
		d5 &= 8191;
		let d6 = c + h0 * r6 + h1 * r5 + h2 * r4 + h3 * r3 + h4 * r2;
		c = d6 >>> 13;
		d6 &= 8191;
		d6 += h5 * r1 + h6 * r0 + h7 * (5 * r9) + h8 * (5 * r8) + h9 * (5 * r7);
		c += d6 >>> 13;
		d6 &= 8191;
		let d7 = c + h0 * r7 + h1 * r6 + h2 * r5 + h3 * r4 + h4 * r3;
		c = d7 >>> 13;
		d7 &= 8191;
		d7 += h5 * r2 + h6 * r1 + h7 * r0 + h8 * (5 * r9) + h9 * (5 * r8);
		c += d7 >>> 13;
		d7 &= 8191;
		let d8 = c + h0 * r8 + h1 * r7 + h2 * r6 + h3 * r5 + h4 * r4;
		c = d8 >>> 13;
		d8 &= 8191;
		d8 += h5 * r3 + h6 * r2 + h7 * r1 + h8 * r0 + h9 * (5 * r9);
		c += d8 >>> 13;
		d8 &= 8191;
		let d9 = c + h0 * r9 + h1 * r8 + h2 * r7 + h3 * r6 + h4 * r5;
		c = d9 >>> 13;
		d9 &= 8191;
		d9 += h5 * r4 + h6 * r3 + h7 * r2 + h8 * r1 + h9 * r0;
		c += d9 >>> 13;
		d9 &= 8191;
		c = (c << 2) + c | 0;
		c = c + d0 | 0;
		d0 = c & 8191;
		c = c >>> 13;
		d1 += c;
		h[0] = d0;
		h[1] = d1;
		h[2] = d2;
		h[3] = d3;
		h[4] = d4;
		h[5] = d5;
		h[6] = d6;
		h[7] = d7;
		h[8] = d8;
		h[9] = d9;
	}
	finalize() {
		const { h, pad } = this;
		const g = /* @__PURE__ */ new Uint16Array(10);
		let c = h[1] >>> 13;
		h[1] &= 8191;
		for (let i = 2; i < 10; i++) {
			h[i] += c;
			c = h[i] >>> 13;
			h[i] &= 8191;
		}
		h[0] += c * 5;
		c = h[0] >>> 13;
		h[0] &= 8191;
		h[1] += c;
		c = h[1] >>> 13;
		h[1] &= 8191;
		h[2] += c;
		g[0] = h[0] + 5;
		c = g[0] >>> 13;
		g[0] &= 8191;
		for (let i = 1; i < 10; i++) {
			g[i] = h[i] + c;
			c = g[i] >>> 13;
			g[i] &= 8191;
		}
		g[9] -= 8192;
		let mask = (c ^ 1) - 1;
		for (let i = 0; i < 10; i++) g[i] &= mask;
		mask = ~mask;
		for (let i = 0; i < 10; i++) h[i] = h[i] & mask | g[i];
		h[0] = (h[0] | h[1] << 13) & 65535;
		h[1] = (h[1] >>> 3 | h[2] << 10) & 65535;
		h[2] = (h[2] >>> 6 | h[3] << 7) & 65535;
		h[3] = (h[3] >>> 9 | h[4] << 4) & 65535;
		h[4] = (h[4] >>> 12 | h[5] << 1 | h[6] << 14) & 65535;
		h[5] = (h[6] >>> 2 | h[7] << 11) & 65535;
		h[6] = (h[7] >>> 5 | h[8] << 8) & 65535;
		h[7] = (h[8] >>> 8 | h[9] << 5) & 65535;
		let f = h[0] + pad[0];
		h[0] = f & 65535;
		for (let i = 1; i < 8; i++) {
			f = (h[i] + pad[i] | 0) + (f >>> 16) | 0;
			h[i] = f & 65535;
		}
		clean(g);
	}
	update(data) {
		aexists(this);
		data = toBytes$1(data);
		abytes(data);
		const { buffer, blockLen } = this;
		const len = data.length;
		for (let pos = 0; pos < len;) {
			const take = Math.min(blockLen - this.pos, len - pos);
			if (take === blockLen) {
				for (; blockLen <= len - pos; pos += blockLen) this.process(data, pos);
				continue;
			}
			buffer.set(data.subarray(pos, pos + take), this.pos);
			this.pos += take;
			pos += take;
			if (this.pos === blockLen) {
				this.process(buffer, 0, false);
				this.pos = 0;
			}
		}
		return this;
	}
	destroy() {
		clean(this.h, this.r, this.buffer, this.pad);
	}
	digestInto(out) {
		aexists(this);
		aoutput(out, this);
		this.finished = true;
		const { buffer, h } = this;
		let { pos } = this;
		if (pos) {
			buffer[pos++] = 1;
			for (; pos < 16; pos++) buffer[pos] = 0;
			this.process(buffer, 0, true);
		}
		this.finalize();
		let opos = 0;
		for (let i = 0; i < 8; i++) {
			out[opos++] = h[i] >>> 0;
			out[opos++] = h[i] >>> 8;
		}
		return out;
	}
	digest() {
		const { buffer, outputLen } = this;
		this.digestInto(buffer);
		const res = buffer.slice(0, outputLen);
		this.destroy();
		return res;
	}
};
function wrapConstructorWithKey(hashCons) {
	const hashC = (msg, key) => hashCons(key).update(toBytes$1(msg)).digest();
	const tmp = hashCons(/* @__PURE__ */ new Uint8Array(32));
	hashC.outputLen = tmp.outputLen;
	hashC.blockLen = tmp.blockLen;
	hashC.create = (key) => hashCons(key);
	return hashC;
}
/** Poly1305 MAC from RFC 8439. */
const poly1305 = wrapConstructorWithKey((key) => new Poly1305(key));
// node_modules/.pnpm/@noble+ciphers@1.3.0/node_modules/@noble/ciphers/esm/chacha.js
/**
* [ChaCha20](https://cr.yp.to/chacha.html) stream cipher, released
* in 2008. Developed after Salsa20, ChaCha aims to increase diffusion per round.
* It was standardized in [RFC 8439](https://datatracker.ietf.org/doc/html/rfc8439) and
* is now used in TLS 1.3.
*
* [XChaCha20](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha)
* extended-nonce variant is also provided. Similar to XSalsa, it's safe to use with
* randomly-generated nonces.
*
* Check out [PDF](http://cr.yp.to/chacha/chacha-20080128.pdf) and
* [wiki](https://en.wikipedia.org/wiki/Salsa20).
* @module
*/
/**
* ChaCha core function.
*/
function chachaCore(s, k, n, out, cnt, rounds = 20) {
	let y00 = s[0], y01 = s[1], y02 = s[2], y03 = s[3], y04 = k[0], y05 = k[1], y06 = k[2], y07 = k[3], y08 = k[4], y09 = k[5], y10 = k[6], y11 = k[7], y12 = cnt, y13 = n[0], y14 = n[1], y15 = n[2];
	let x00 = y00, x01 = y01, x02 = y02, x03 = y03, x04 = y04, x05 = y05, x06 = y06, x07 = y07, x08 = y08, x09 = y09, x10 = y10, x11 = y11, x12 = y12, x13 = y13, x14 = y14, x15 = y15;
	for (let r = 0; r < rounds; r += 2) {
		x00 = x00 + x04 | 0;
		x12 = rotl$2(x12 ^ x00, 16);
		x08 = x08 + x12 | 0;
		x04 = rotl$2(x04 ^ x08, 12);
		x00 = x00 + x04 | 0;
		x12 = rotl$2(x12 ^ x00, 8);
		x08 = x08 + x12 | 0;
		x04 = rotl$2(x04 ^ x08, 7);
		x01 = x01 + x05 | 0;
		x13 = rotl$2(x13 ^ x01, 16);
		x09 = x09 + x13 | 0;
		x05 = rotl$2(x05 ^ x09, 12);
		x01 = x01 + x05 | 0;
		x13 = rotl$2(x13 ^ x01, 8);
		x09 = x09 + x13 | 0;
		x05 = rotl$2(x05 ^ x09, 7);
		x02 = x02 + x06 | 0;
		x14 = rotl$2(x14 ^ x02, 16);
		x10 = x10 + x14 | 0;
		x06 = rotl$2(x06 ^ x10, 12);
		x02 = x02 + x06 | 0;
		x14 = rotl$2(x14 ^ x02, 8);
		x10 = x10 + x14 | 0;
		x06 = rotl$2(x06 ^ x10, 7);
		x03 = x03 + x07 | 0;
		x15 = rotl$2(x15 ^ x03, 16);
		x11 = x11 + x15 | 0;
		x07 = rotl$2(x07 ^ x11, 12);
		x03 = x03 + x07 | 0;
		x15 = rotl$2(x15 ^ x03, 8);
		x11 = x11 + x15 | 0;
		x07 = rotl$2(x07 ^ x11, 7);
		x00 = x00 + x05 | 0;
		x15 = rotl$2(x15 ^ x00, 16);
		x10 = x10 + x15 | 0;
		x05 = rotl$2(x05 ^ x10, 12);
		x00 = x00 + x05 | 0;
		x15 = rotl$2(x15 ^ x00, 8);
		x10 = x10 + x15 | 0;
		x05 = rotl$2(x05 ^ x10, 7);
		x01 = x01 + x06 | 0;
		x12 = rotl$2(x12 ^ x01, 16);
		x11 = x11 + x12 | 0;
		x06 = rotl$2(x06 ^ x11, 12);
		x01 = x01 + x06 | 0;
		x12 = rotl$2(x12 ^ x01, 8);
		x11 = x11 + x12 | 0;
		x06 = rotl$2(x06 ^ x11, 7);
		x02 = x02 + x07 | 0;
		x13 = rotl$2(x13 ^ x02, 16);
		x08 = x08 + x13 | 0;
		x07 = rotl$2(x07 ^ x08, 12);
		x02 = x02 + x07 | 0;
		x13 = rotl$2(x13 ^ x02, 8);
		x08 = x08 + x13 | 0;
		x07 = rotl$2(x07 ^ x08, 7);
		x03 = x03 + x04 | 0;
		x14 = rotl$2(x14 ^ x03, 16);
		x09 = x09 + x14 | 0;
		x04 = rotl$2(x04 ^ x09, 12);
		x03 = x03 + x04 | 0;
		x14 = rotl$2(x14 ^ x03, 8);
		x09 = x09 + x14 | 0;
		x04 = rotl$2(x04 ^ x09, 7);
	}
	let oi = 0;
	out[oi++] = y00 + x00 | 0;
	out[oi++] = y01 + x01 | 0;
	out[oi++] = y02 + x02 | 0;
	out[oi++] = y03 + x03 | 0;
	out[oi++] = y04 + x04 | 0;
	out[oi++] = y05 + x05 | 0;
	out[oi++] = y06 + x06 | 0;
	out[oi++] = y07 + x07 | 0;
	out[oi++] = y08 + x08 | 0;
	out[oi++] = y09 + x09 | 0;
	out[oi++] = y10 + x10 | 0;
	out[oi++] = y11 + x11 | 0;
	out[oi++] = y12 + x12 | 0;
	out[oi++] = y13 + x13 | 0;
	out[oi++] = y14 + x14 | 0;
	out[oi++] = y15 + x15 | 0;
}
/**
* hchacha helper method, used primarily in xchacha, to hash
* key and nonce into key' and nonce'.
* Same as chachaCore, but there doesn't seem to be a way to move the block
* out without 25% performance hit.
*/
function hchacha(s, k, i, o32) {
	let x00 = s[0], x01 = s[1], x02 = s[2], x03 = s[3], x04 = k[0], x05 = k[1], x06 = k[2], x07 = k[3], x08 = k[4], x09 = k[5], x10 = k[6], x11 = k[7], x12 = i[0], x13 = i[1], x14 = i[2], x15 = i[3];
	for (let r = 0; r < 20; r += 2) {
		x00 = x00 + x04 | 0;
		x12 = rotl$2(x12 ^ x00, 16);
		x08 = x08 + x12 | 0;
		x04 = rotl$2(x04 ^ x08, 12);
		x00 = x00 + x04 | 0;
		x12 = rotl$2(x12 ^ x00, 8);
		x08 = x08 + x12 | 0;
		x04 = rotl$2(x04 ^ x08, 7);
		x01 = x01 + x05 | 0;
		x13 = rotl$2(x13 ^ x01, 16);
		x09 = x09 + x13 | 0;
		x05 = rotl$2(x05 ^ x09, 12);
		x01 = x01 + x05 | 0;
		x13 = rotl$2(x13 ^ x01, 8);
		x09 = x09 + x13 | 0;
		x05 = rotl$2(x05 ^ x09, 7);
		x02 = x02 + x06 | 0;
		x14 = rotl$2(x14 ^ x02, 16);
		x10 = x10 + x14 | 0;
		x06 = rotl$2(x06 ^ x10, 12);
		x02 = x02 + x06 | 0;
		x14 = rotl$2(x14 ^ x02, 8);
		x10 = x10 + x14 | 0;
		x06 = rotl$2(x06 ^ x10, 7);
		x03 = x03 + x07 | 0;
		x15 = rotl$2(x15 ^ x03, 16);
		x11 = x11 + x15 | 0;
		x07 = rotl$2(x07 ^ x11, 12);
		x03 = x03 + x07 | 0;
		x15 = rotl$2(x15 ^ x03, 8);
		x11 = x11 + x15 | 0;
		x07 = rotl$2(x07 ^ x11, 7);
		x00 = x00 + x05 | 0;
		x15 = rotl$2(x15 ^ x00, 16);
		x10 = x10 + x15 | 0;
		x05 = rotl$2(x05 ^ x10, 12);
		x00 = x00 + x05 | 0;
		x15 = rotl$2(x15 ^ x00, 8);
		x10 = x10 + x15 | 0;
		x05 = rotl$2(x05 ^ x10, 7);
		x01 = x01 + x06 | 0;
		x12 = rotl$2(x12 ^ x01, 16);
		x11 = x11 + x12 | 0;
		x06 = rotl$2(x06 ^ x11, 12);
		x01 = x01 + x06 | 0;
		x12 = rotl$2(x12 ^ x01, 8);
		x11 = x11 + x12 | 0;
		x06 = rotl$2(x06 ^ x11, 7);
		x02 = x02 + x07 | 0;
		x13 = rotl$2(x13 ^ x02, 16);
		x08 = x08 + x13 | 0;
		x07 = rotl$2(x07 ^ x08, 12);
		x02 = x02 + x07 | 0;
		x13 = rotl$2(x13 ^ x02, 8);
		x08 = x08 + x13 | 0;
		x07 = rotl$2(x07 ^ x08, 7);
		x03 = x03 + x04 | 0;
		x14 = rotl$2(x14 ^ x03, 16);
		x09 = x09 + x14 | 0;
		x04 = rotl$2(x04 ^ x09, 12);
		x03 = x03 + x04 | 0;
		x14 = rotl$2(x14 ^ x03, 8);
		x09 = x09 + x14 | 0;
		x04 = rotl$2(x04 ^ x09, 7);
	}
	let oi = 0;
	o32[oi++] = x00;
	o32[oi++] = x01;
	o32[oi++] = x02;
	o32[oi++] = x03;
	o32[oi++] = x12;
	o32[oi++] = x13;
	o32[oi++] = x14;
	o32[oi++] = x15;
}
/**
* XChaCha eXtended-nonce ChaCha. 24-byte nonce.
* With 24-byte nonce, it's safe to use fill it with random (CSPRNG).
* https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha
*/
const xchacha20 = /* @__PURE__ */ createCipher(chachaCore, {
	counterRight: false,
	counterLength: 8,
	extendNonceFn: hchacha,
	allowShortKeys: false
});
const ZEROS16 = /* @__PURE__ */ new Uint8Array(16);
const updatePadded = (h, msg) => {
	h.update(msg);
	const left = msg.length % 16;
	if (left) h.update(ZEROS16.subarray(left));
};
const ZEROS32 = /* @__PURE__ */ new Uint8Array(32);
function computeTag(fn, key, nonce, data, AAD) {
	const authKey = fn(key, nonce, ZEROS32);
	const h = poly1305.create(authKey);
	if (AAD) updatePadded(h, AAD);
	updatePadded(h, data);
	const num = u64Lengths(data.length, AAD ? AAD.length : 0, true);
	h.update(num);
	const res = h.digest();
	clean(authKey, num);
	return res;
}
/**
* AEAD algorithm from RFC 8439.
* Salsa20 and chacha (RFC 8439) use poly1305 differently.
* We could have composed them similar to:
* https://github.com/paulmillr/scure-base/blob/b266c73dde977b1dd7ef40ef7a23cc15aab526b3/index.ts#L250
* But it's hard because of authKey:
* In salsa20, authKey changes position in salsa stream.
* In chacha, authKey can't be computed inside computeTag, it modifies the counter.
*/
const _poly1305_aead = (xorStream) => (key, nonce, AAD) => {
	const tagLength = 16;
	return {
		encrypt(plaintext, output) {
			const plength = plaintext.length;
			output = getOutput(plength + tagLength, output, false);
			output.set(plaintext);
			const oPlain = output.subarray(0, -16);
			xorStream(key, nonce, oPlain, oPlain, 1);
			const tag = computeTag(xorStream, key, nonce, oPlain, AAD);
			output.set(tag, plength);
			clean(tag);
			return output;
		},
		decrypt(ciphertext, output) {
			output = getOutput(ciphertext.length - tagLength, output, false);
			const data = ciphertext.subarray(0, -16);
			const passedTag = ciphertext.subarray(-16);
			const tag = computeTag(xorStream, key, nonce, data, AAD);
			if (!equalBytes$1(passedTag, tag)) throw new Error("invalid tag");
			output.set(ciphertext.subarray(0, -16));
			xorStream(key, nonce, output, output, 1);
			clean(tag);
			return output;
		}
	};
};
/**
* XChaCha20-Poly1305 extended-nonce chacha.
*
* Can be safely used with random nonces (CSPRNG).
* See [IRTF draft](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha).
*/
const xchacha20poly1305 = /* @__PURE__ */ wrapCipher({
	blockSize: 64,
	nonceLength: 24,
	tagLength: 16
}, _poly1305_aead(xchacha20));
// src/hostkey/index.js
const SALT_LEN = 16;
const NONCE_LEN = 24;
const SCRYPT = {
	N: 2 ** 15,
	r: 8,
	p: 1,
	dkLen: 32
};
/** Encrypt a store object under a password. Returns a self-contained blob. */
function sealStore(storeObj, password) {
	const salt = randomBytes$4(SALT_LEN);
	const key = scrypt$2(passwordToBytes(password), salt, SCRYPT);
	const nonce = randomBytes$4(NONCE_LEN);
	const plaintext = new TextEncoder().encode(JSON.stringify(storeObj));
	const ciphertext = xchacha20poly1305(key, nonce).encrypt(plaintext);
	return concat$1(new Uint8Array([1]), salt, nonce, ciphertext);
}
/** Decrypt + verify a blob. Throws on a wrong password or any tamper. */
function openStore(blob, password) {
	if (blob[0] !== 1) throw new Error("unsupported store version");
	const salt = blob.slice(1, 17);
	const nonce = blob.slice(17, 41);
	const ciphertext = blob.slice(41);
	const key = scrypt$2(passwordToBytes(password), salt, SCRYPT);
	const plaintext = xchacha20poly1305(key, nonce).decrypt(ciphertext);
	return JSON.parse(new TextDecoder().decode(plaintext));
}
function passwordToBytes(p) {
	return new TextEncoder().encode(p.normalize("NFKC"));
}
function concat$1(...arrays) {
	const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
	let o = 0;
	for (const a of arrays) {
		out.set(a, o);
		o += a.length;
	}
	return out;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/_version.js
/**
*  The current version of Ethers.
*/
const version = "6.17.0";
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/properties.js
/**
*  Property helper functions.
*
*  @_subsection api/utils:Properties  [about-properties]
*/
function checkType(value, type, name) {
	const types = type.split("|").map((t) => t.trim());
	for (let i = 0; i < types.length; i++) switch (type) {
		case "any": return;
		case "bigint":
		case "boolean":
		case "number":
		case "string": if (typeof value === type) return;
	}
	const error = /* @__PURE__ */ new Error(`invalid value for type ${type}`);
	error.code = "INVALID_ARGUMENT";
	error.argument = `value.${name}`;
	error.value = value;
	throw error;
}
/**
*  Resolves to a new object that is a copy of %%value%%, but with all
*  values resolved.
*/
async function resolveProperties(value) {
	const keys = Object.keys(value);
	return (await Promise.all(keys.map((k) => Promise.resolve(value[k])))).reduce((accum, v, index) => {
		accum[keys[index]] = v;
		return accum;
	}, {});
}
/**
*  Assigns the %%values%% to %%target%% as read-only values.
*
*  It %%types%% is specified, the values are checked.
*/
function defineProperties(target, values, types) {
	for (let key in values) {
		let value = values[key];
		const type = types ? types[key] : null;
		if (type) checkType(value, type, key);
		Object.defineProperty(target, key, {
			enumerable: true,
			value,
			writable: false
		});
	}
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/errors.js
/**
*  All errors in ethers include properties to ensure they are both
*  human-readable (i.e. ``.message``) and machine-readable (i.e. ``.code``).
*
*  The [[isError]] function can be used to check the error ``code`` and
*  provide a type guard for the properties present on that error interface.
*
*  @_section: api/utils/errors:Errors  [about-errors]
*/
function stringify(value, seen) {
	if (value == null) return "null";
	if (seen == null) seen = /* @__PURE__ */ new Set();
	if (typeof value === "object") {
		if (seen.has(value)) return "[Circular]";
		seen.add(value);
	}
	if (Array.isArray(value)) return "[ " + value.map((v) => stringify(v, seen)).join(", ") + " ]";
	if (value instanceof Uint8Array) {
		const HEX = "0123456789abcdef";
		let result = "0x";
		for (let i = 0; i < value.length; i++) {
			result += HEX[value[i] >> 4];
			result += HEX[value[i] & 15];
		}
		return result;
	}
	if (typeof value === "object" && typeof value.toJSON === "function") return stringify(value.toJSON(), seen);
	switch (typeof value) {
		case "boolean":
		case "number":
		case "symbol": return value.toString();
		case "bigint": return BigInt(value).toString();
		case "string": return JSON.stringify(value);
		case "object": {
			const keys = Object.keys(value);
			keys.sort();
			return "{ " + keys.map((k) => `${stringify(k, seen)}: ${stringify(value[k], seen)}`).join(", ") + " }";
		}
	}
	return `[ COULD NOT SERIALIZE ]`;
}
/**
*  Returns true if the %%error%% matches an error thrown by ethers
*  that matches the error %%code%%.
*
*  In TypeScript environments, this can be used to check that %%error%%
*  matches an EthersError type, which means the expected properties will
*  be set.
*
*  @See [ErrorCodes](api:ErrorCode)
*  @example
*    try {
*      // code....
*    } catch (e) {
*      if (isError(e, "CALL_EXCEPTION")) {
*          // The Type Guard has validated this object
*          console.log(e.data);
*      }
*    }
*/
function isError(error, code) {
	return error && error.code === code;
}
/**
*  Returns a new Error configured to the format ethers emits errors, with
*  the %%message%%, [[api:ErrorCode]] %%code%% and additional properties
*  for the corresponding EthersError.
*
*  Each error in ethers includes the version of ethers, a
*  machine-readable [[ErrorCode]], and depending on %%code%%, additional
*  required properties. The error message will also include the %%message%%,
*  ethers version, %%code%% and all additional properties, serialized.
*/
function makeError(message, code, info) {
	let shortMessage = message;
	{
		const details = [];
		if (info) {
			if ("message" in info || "code" in info || "name" in info) throw new Error(`value will overwrite populated values: ${stringify(info)}`);
			for (const key in info) {
				if (key === "shortMessage") continue;
				const value = info[key];
				details.push(key + "=" + stringify(value));
			}
		}
		details.push(`code=${code}`);
		details.push(`version=${version}`);
		if (details.length) message += " (" + details.join(", ") + ")";
	}
	let error;
	switch (code) {
		case "INVALID_ARGUMENT":
			error = new TypeError(message);
			break;
		case "NUMERIC_FAULT":
		case "BUFFER_OVERRUN":
			error = new RangeError(message);
			break;
		default: error = new Error(message);
	}
	defineProperties(error, { code });
	if (info) Object.assign(error, info);
	if (error.shortMessage == null) defineProperties(error, { shortMessage });
	return error;
}
/**
*  Throws an EthersError with %%message%%, %%code%% and additional error
*  %%info%% when %%check%% is falsish..
*
*  @see [[api:makeError]]
*/
function assert(check, message, code, info) {
	if (!check) throw makeError(message, code, info);
}
/**
*  A simple helper to simply ensuring provided arguments match expected
*  constraints, throwing if not.
*
*  In TypeScript environments, the %%check%% has been asserted true, so
*  any further code does not need additional compile-time checks.
*/
function assertArgument(check, message, name, value) {
	assert(check, message, "INVALID_ARGUMENT", {
		argument: name,
		value
	});
}
function assertArgumentCount(count, expectedCount, message) {
	if (message == null) message = "";
	if (message) message = ": " + message;
	assert(count >= expectedCount, "missing argument" + message, "MISSING_ARGUMENT", {
		count,
		expectedCount
	});
	assert(count <= expectedCount, "too many arguments" + message, "UNEXPECTED_ARGUMENT", {
		count,
		expectedCount
	});
}
const _normalizeForms = [
	"NFD",
	"NFC",
	"NFKD",
	"NFKC"
].reduce((accum, form) => {
	try {
		/* c8 ignore start */
		if ("test".normalize(form) !== "test") throw new Error("bad");
		/* c8 ignore stop */
		if (form === "NFD") {
			/* c8 ignore start */
			if (String.fromCharCode(233).normalize("NFD") !== String.fromCharCode(101, 769)) throw new Error("broken");
		}
		accum.push(form);
	} catch (error) {}
	return accum;
}, []);
/**
*  Throws if the normalization %%form%% is not supported.
*/
function assertNormalize(form) {
	assert(_normalizeForms.indexOf(form) >= 0, "platform missing String.prototype.normalize", "UNSUPPORTED_OPERATION", {
		operation: "String.prototype.normalize",
		info: { form }
	});
}
/**
*  Many classes use file-scoped values to guard the constructor,
*  making it effectively private. This facilitates that pattern
*  by ensuring the %%givenGaurd%% matches the file-scoped %%guard%%,
*  throwing if not, indicating the %%className%% if provided.
*/
function assertPrivate(givenGuard, guard, className) {
	if (className == null) className = "";
	if (givenGuard !== guard) {
		let method = className, operation = "new";
		if (className) {
			method += ".";
			operation += " " + className;
		}
		assert(false, `private constructor; use ${method}from* methods`, "UNSUPPORTED_OPERATION", { operation });
	}
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/data.js
/**
*  Some data helpers.
*
*
*  @_subsection api/utils:Data Helpers  [about-data]
*/
function _getBytes(value, name, copy) {
	if (value instanceof Uint8Array) {
		if (copy) return new Uint8Array(value);
		return value;
	}
	if (typeof value === "string" && value.length % 2 === 0 && value.match(/^0x[0-9a-f]*$/i)) {
		const result = new Uint8Array((value.length - 2) / 2);
		let offset = 2;
		for (let i = 0; i < result.length; i++) {
			result[i] = parseInt(value.substring(offset, offset + 2), 16);
			offset += 2;
		}
		return result;
	}
	assertArgument(false, "invalid BytesLike value", name || "value", value);
}
/**
*  Get a typed Uint8Array for %%value%%. If already a Uint8Array
*  the original %%value%% is returned; if a copy is required use
*  [[getBytesCopy]].
*
*  @see: getBytesCopy
*/
function getBytes(value, name) {
	return _getBytes(value, name, false);
}
/**
*  Get a typed Uint8Array for %%value%%, creating a copy if necessary
*  to prevent any modifications of the returned value from being
*  reflected elsewhere.
*
*  @see: getBytes
*/
function getBytesCopy(value, name) {
	return _getBytes(value, name, true);
}
/**
*  Returns true if %%value%% is a valid [[HexString]].
*
*  If %%length%% is ``true`` or a //number//, it also checks that
*  %%value%% is a valid [[DataHexString]] of %%length%% (if a //number//)
*  bytes of data (e.g. ``0x1234`` is 2 bytes).
*/
function isHexString(value, length) {
	if (typeof value !== "string" || !value.match(/^0x[0-9A-Fa-f]*$/)) return false;
	if (typeof length === "number" && value.length !== 2 + 2 * length) return false;
	if (length === true && value.length % 2 !== 0) return false;
	return true;
}
/**
*  Returns true if %%value%% is a valid representation of arbitrary
*  data (i.e. a valid [[DataHexString]] or a Uint8Array).
*/
function isBytesLike(value) {
	return isHexString(value, true) || value instanceof Uint8Array;
}
const HexCharacters = "0123456789abcdef";
/**
*  Returns a [[DataHexString]] representation of %%data%%.
*/
function hexlify(data) {
	const bytes = getBytes(data);
	let result = "0x";
	for (let i = 0; i < bytes.length; i++) {
		const v = bytes[i];
		result += HexCharacters[(v & 240) >> 4] + HexCharacters[v & 15];
	}
	return result;
}
/**
*  Returns a [[DataHexString]] by concatenating all values
*  within %%data%%.
*/
function concat(datas) {
	return "0x" + datas.map((d) => hexlify(d).substring(2)).join("");
}
/**
*  Returns the length of %%data%%, in bytes.
*/
function dataLength(data) {
	if (isHexString(data, true)) return (data.length - 2) / 2;
	return getBytes(data).length;
}
/**
*  Returns a [[DataHexString]] by slicing %%data%% from the %%start%%
*  offset to the %%end%% offset.
*
*  By default %%start%% is 0 and %%end%% is the length of %%data%%.
*/
function dataSlice(data, start, end) {
	const bytes = getBytes(data);
	if (end != null && end > bytes.length) assert(false, "cannot slice beyond data bounds", "BUFFER_OVERRUN", {
		buffer: bytes,
		length: bytes.length,
		offset: end
	});
	return hexlify(bytes.slice(start == null ? 0 : start, end == null ? bytes.length : end));
}
function zeroPad(data, length, left) {
	const bytes = getBytes(data);
	assert(length >= bytes.length, "padding exceeds data length", "BUFFER_OVERRUN", {
		buffer: new Uint8Array(bytes),
		length,
		offset: length + 1
	});
	const result = new Uint8Array(length);
	result.fill(0);
	if (left) result.set(bytes, length - bytes.length);
	else result.set(bytes, 0);
	return hexlify(result);
}
/**
*  Return the [[DataHexString]] of %%data%% padded on the **left**
*  to %%length%% bytes.
*
*  If %%data%% already exceeds %%length%%, a [[BufferOverrunError]] is
*  thrown.
*
*  This pads data the same as **values** are in Solidity
*  (e.g. ``uint128``).
*/
function zeroPadValue(data, length) {
	return zeroPad(data, length, true);
}
/**
*  Return the [[DataHexString]] of %%data%% padded on the **right**
*  to %%length%% bytes.
*
*  If %%data%% already exceeds %%length%%, a [[BufferOverrunError]] is
*  thrown.
*
*  This pads data the same as **bytes** are in Solidity
*  (e.g. ``bytes16``).
*/
function zeroPadBytes(data, length) {
	return zeroPad(data, length, false);
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/maths.js
/**
*  Some mathematic operations.
*
*  @_subsection: api/utils:Math Helpers  [about-maths]
*/
const BN_0$6 = BigInt(0);
const BN_1$3 = BigInt(1);
const maxValue = 0x1fffffffffffff;
/**
*  Convert %%value%% from a twos-compliment representation of %%width%%
*  bits to its value.
*
*  If the highest bit is ``1``, the result will be negative.
*/
function fromTwos(_value, _width) {
	const value = getUint(_value, "value");
	const width = BigInt(getNumber(_width, "width"));
	assert(value >> width === BN_0$6, "overflow", "NUMERIC_FAULT", {
		operation: "fromTwos",
		fault: "overflow",
		value: _value
	});
	if (value >> width - BN_1$3) {
		const mask = (BN_1$3 << width) - BN_1$3;
		return -((~value & mask) + BN_1$3);
	}
	return value;
}
/**
*  Convert %%value%% to a twos-compliment representation of
*  %%width%% bits.
*
*  The result will always be positive.
*/
function toTwos(_value, _width) {
	let value = getBigInt(_value, "value");
	const width = BigInt(getNumber(_width, "width"));
	const limit = BN_1$3 << width - BN_1$3;
	if (value < BN_0$6) {
		value = -value;
		assert(value <= limit, "too low", "NUMERIC_FAULT", {
			operation: "toTwos",
			fault: "overflow",
			value: _value
		});
		const mask = (BN_1$3 << width) - BN_1$3;
		return (~value & mask) + BN_1$3;
	} else assert(value < limit, "too high", "NUMERIC_FAULT", {
		operation: "toTwos",
		fault: "overflow",
		value: _value
	});
	return value;
}
/**
*  Mask %%value%% with a bitmask of %%bits%% ones.
*/
function mask(_value, _bits) {
	const value = getUint(_value, "value");
	const bits = BigInt(getNumber(_bits, "bits"));
	return value & (BN_1$3 << bits) - BN_1$3;
}
/**
*  Gets a BigInt from %%value%%. If it is an invalid value for
*  a BigInt, then an ArgumentError will be thrown for %%name%%.
*/
function getBigInt(value, name) {
	switch (typeof value) {
		case "bigint": return value;
		case "number":
			assertArgument(Number.isInteger(value), "underflow", name || "value", value);
			assertArgument(value >= -0x1fffffffffffff && value <= maxValue, "overflow", name || "value", value);
			return BigInt(value);
		case "string": try {
			if (value === "") throw new Error("empty string");
			if (value[0] === "-" && value[1] !== "-") return -BigInt(value.substring(1));
			return BigInt(value);
		} catch (e) {
			assertArgument(false, `invalid BigNumberish string: ${e.message}`, name || "value", value);
		}
	}
	assertArgument(false, "invalid BigNumberish value", name || "value", value);
}
/**
*  Returns %%value%% as a bigint, validating it is valid as a bigint
*  value and that it is positive.
*/
function getUint(value, name) {
	const result = getBigInt(value, name);
	assert(result >= BN_0$6, "unsigned value cannot be negative", "NUMERIC_FAULT", {
		fault: "overflow",
		operation: "getUint",
		value
	});
	return result;
}
const Nibbles$1 = "0123456789abcdef";
function toBigInt(value) {
	if (value instanceof Uint8Array) {
		let result = "0x0";
		for (const v of value) {
			result += Nibbles$1[v >> 4];
			result += Nibbles$1[v & 15];
		}
		return BigInt(result);
	}
	return getBigInt(value);
}
/**
*  Gets a //number// from %%value%%. If it is an invalid value for
*  a //number//, then an ArgumentError will be thrown for %%name%%.
*/
function getNumber(value, name) {
	switch (typeof value) {
		case "bigint":
			assertArgument(value >= -0x1fffffffffffff && value <= maxValue, "overflow", name || "value", value);
			return Number(value);
		case "number":
			assertArgument(Number.isInteger(value), "underflow", name || "value", value);
			assertArgument(value >= -0x1fffffffffffff && value <= maxValue, "overflow", name || "value", value);
			return value;
		case "string": try {
			if (value === "") throw new Error("empty string");
			return getNumber(BigInt(value), name);
		} catch (e) {
			assertArgument(false, `invalid numeric string: ${e.message}`, name || "value", value);
		}
	}
	assertArgument(false, "invalid numeric value", name || "value", value);
}
/**
*  Converts %%value%% to a number. If %%value%% is a Uint8Array, it
*  is treated as Big Endian data. Throws if the value is not safe.
*/
function toNumber(value) {
	return getNumber(toBigInt(value));
}
/**
*  Converts %%value%% to a Big Endian hexstring, optionally padded to
*  %%width%% bytes.
*/
function toBeHex(_value, _width) {
	const value = getUint(_value, "value");
	let result = value.toString(16);
	if (_width == null) {
		if (result.length % 2) result = "0" + result;
	} else {
		const width = getNumber(_width, "width");
		if (width === 0 && value === BN_0$6) return "0x";
		assert(width * 2 >= result.length, `value exceeds width (${width} bytes)`, "NUMERIC_FAULT", {
			operation: "toBeHex",
			fault: "overflow",
			value: _value
		});
		while (result.length < width * 2) result = "0" + result;
	}
	return "0x" + result;
}
/**
*  Converts %%value%% to a Big Endian Uint8Array.
*/
function toBeArray(_value, _width) {
	const value = getUint(_value, "value");
	if (value === BN_0$6) {
		const width = _width != null ? getNumber(_width, "width") : 0;
		return new Uint8Array(width);
	}
	let hex = value.toString(16);
	if (hex.length % 2) hex = "0" + hex;
	if (_width != null) {
		const width = getNumber(_width, "width");
		while (hex.length < width * 2) hex = "00" + hex;
		assert(width * 2 === hex.length, `value exceeds width (${width} bytes)`, "NUMERIC_FAULT", {
			operation: "toBeArray",
			fault: "overflow",
			value: _value
		});
	}
	const result = new Uint8Array(hex.length / 2);
	for (let i = 0; i < result.length; i++) {
		const offset = i * 2;
		result[i] = parseInt(hex.substring(offset, offset + 2), 16);
	}
	return result;
}
/**
*  Returns a [[HexString]] for %%value%% safe to use as a //Quantity//.
*
*  A //Quantity// does not have and leading 0 values unless the value is
*  the literal value `0x0`. This is most commonly used for JSSON-RPC
*  numeric values.
*/
function toQuantity(value) {
	let result = hexlify(isBytesLike(value) ? value : toBeArray(value)).substring(2);
	while (result.startsWith("0")) result = result.substring(1);
	if (result === "") result = "0";
	return "0x" + result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/base58.js
/**
*  The [Base58 Encoding](link-base58) scheme allows a **numeric** value
*  to be encoded as a compact string using a radix of 58 using only
*  alpha-numeric characters. Confusingly similar characters are omitted
*  (i.e. ``"l0O"``).
*
*  Note that Base58 encodes a **numeric** value, not arbitrary bytes,
*  since any zero-bytes on the left would get removed. To mitigate this
*  issue most schemes that use Base58 choose specific high-order values
*  to ensure non-zero prefixes.
*
*  @_subsection: api/utils:Base58 Encoding [about-base58]
*/
const Alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
let Lookup = null;
function getAlpha(letter) {
	if (Lookup == null) {
		Lookup = {};
		for (let i = 0; i < 58; i++) Lookup[Alphabet[i]] = BigInt(i);
	}
	const result = Lookup[letter];
	assertArgument(result != null, `invalid base58 value`, "letter", letter);
	return result;
}
const BN_0$5 = BigInt(0);
const BN_58 = BigInt(58);
/**
*  Encode %%value%% as a Base58-encoded string.
*/
function encodeBase58(_value) {
	const bytes = getBytes(_value);
	let value = toBigInt(bytes);
	let result = "";
	while (value) {
		result = Alphabet[Number(value % BN_58)] + result;
		value /= BN_58;
	}
	for (let i = 0; i < bytes.length; i++) {
		if (bytes[i]) break;
		result = Alphabet[0] + result;
	}
	return result;
}
/**
*  Decode the Base58-encoded %%value%%.
*/
function decodeBase58(value) {
	let result = BN_0$5;
	for (let i = 0; i < value.length; i++) {
		result *= BN_58;
		result += getAlpha(value[i]);
	}
	return result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/utf8.js
/**
*  Using strings in Ethereum (or any security-basd system) requires
*  additional care. These utilities attempt to mitigate some of the
*  safety issues as well as provide the ability to recover and analyse
*  strings.
*
*  @_subsection api/utils:Strings and UTF-8  [about-strings]
*/
function errorFunc(reason, offset, bytes, output, badCodepoint) {
	assertArgument(false, `invalid codepoint at offset ${offset}; ${reason}`, "bytes", bytes);
}
function ignoreFunc(reason, offset, bytes, output, badCodepoint) {
	if (reason === "BAD_PREFIX" || reason === "UNEXPECTED_CONTINUE") {
		let i = 0;
		for (let o = offset + 1; o < bytes.length; o++) {
			if (bytes[o] >> 6 !== 2) break;
			i++;
		}
		return i;
	}
	if (reason === "OVERRUN") return bytes.length - offset - 1;
	return 0;
}
function replaceFunc(reason, offset, bytes, output, badCodepoint) {
	if (reason === "OVERLONG") {
		assertArgument(typeof badCodepoint === "number", "invalid bad code point for replacement", "badCodepoint", badCodepoint);
		output.push(badCodepoint);
		return 0;
	}
	output.push(65533);
	return ignoreFunc(reason, offset, bytes, output, badCodepoint);
}
/**
*  A handful of popular, built-in UTF-8 error handling strategies.
*
*  **``"error"``** - throws on ANY illegal UTF-8 sequence or
*  non-canonical (overlong) codepoints (this is the default)
*
*  **``"ignore"``** - silently drops any illegal UTF-8 sequence
*  and accepts non-canonical (overlong) codepoints
*
*  **``"replace"``** - replace any illegal UTF-8 sequence with the
*  UTF-8 replacement character (i.e. ``"\\ufffd"``) and accepts
*  non-canonical (overlong) codepoints
*
*  @returns: Record<"error" | "ignore" | "replace", Utf8ErrorFunc>
*/
const Utf8ErrorFuncs = Object.freeze({
	error: errorFunc,
	ignore: ignoreFunc,
	replace: replaceFunc
});
function getUtf8CodePoints(_bytes, onError) {
	if (onError == null) onError = Utf8ErrorFuncs.error;
	const bytes = getBytes(_bytes, "bytes");
	const result = [];
	let i = 0;
	while (i < bytes.length) {
		const c = bytes[i++];
		if (c >> 7 === 0) {
			result.push(c);
			continue;
		}
		let extraLength = null;
		let overlongMask = null;
		if ((c & 224) === 192) {
			extraLength = 1;
			overlongMask = 127;
		} else if ((c & 240) === 224) {
			extraLength = 2;
			overlongMask = 2047;
		} else if ((c & 248) === 240) {
			extraLength = 3;
			overlongMask = 65535;
		} else {
			if ((c & 192) === 128) i += onError("UNEXPECTED_CONTINUE", i - 1, bytes, result);
			else i += onError("BAD_PREFIX", i - 1, bytes, result);
			continue;
		}
		if (i - 1 + extraLength >= bytes.length) {
			i += onError("OVERRUN", i - 1, bytes, result);
			continue;
		}
		let res = c & (1 << 8 - extraLength - 1) - 1;
		for (let j = 0; j < extraLength; j++) {
			let nextChar = bytes[i];
			if ((nextChar & 192) != 128) {
				i += onError("MISSING_CONTINUE", i, bytes, result);
				res = null;
				break;
			}
			res = res << 6 | nextChar & 63;
			i++;
		}
		if (res === null) continue;
		if (res > 1114111) {
			i += onError("OUT_OF_RANGE", i - 1 - extraLength, bytes, result, res);
			continue;
		}
		if (res >= 55296 && res <= 57343) {
			i += onError("UTF16_SURROGATE", i - 1 - extraLength, bytes, result, res);
			continue;
		}
		if (res <= overlongMask) {
			i += onError("OVERLONG", i - 1 - extraLength, bytes, result, res);
			continue;
		}
		result.push(res);
	}
	return result;
}
/**
*  Returns the UTF-8 byte representation of %%str%%.
*
*  If %%form%% is specified, the string is normalized.
*/
function toUtf8Bytes(str, form) {
	assertArgument(typeof str === "string", "invalid string value", "str", str);
	if (form != null) {
		assertNormalize(form);
		str = str.normalize(form);
	}
	let result = [];
	for (let i = 0; i < str.length; i++) {
		const c = str.charCodeAt(i);
		if (c < 128) result.push(c);
		else if (c < 2048) {
			result.push(c >> 6 | 192);
			result.push(c & 63 | 128);
		} else if ((c & 64512) == 55296) {
			i++;
			const c2 = str.charCodeAt(i);
			assertArgument(i < str.length && (c2 & 64512) === 56320, "invalid surrogate pair", "str", str);
			const pair = 65536 + ((c & 1023) << 10) + (c2 & 1023);
			result.push(pair >> 18 | 240);
			result.push(pair >> 12 & 63 | 128);
			result.push(pair >> 6 & 63 | 128);
			result.push(pair & 63 | 128);
		} else {
			result.push(c >> 12 | 224);
			result.push(c >> 6 & 63 | 128);
			result.push(c & 63 | 128);
		}
	}
	return new Uint8Array(result);
}
function _toUtf8String(codePoints) {
	return codePoints.map((codePoint) => {
		if (codePoint <= 65535) return String.fromCharCode(codePoint);
		codePoint -= 65536;
		return String.fromCharCode((codePoint >> 10 & 1023) + 55296, (codePoint & 1023) + 56320);
	}).join("");
}
/**
*  Returns the string represented by the UTF-8 data %%bytes%%.
*
*  When %%onError%% function is specified, it is called on UTF-8
*  errors allowing recovery using the [[Utf8ErrorFunc]] API.
*  (default: [error](Utf8ErrorFuncs))
*/
function toUtf8String(bytes, onError) {
	return _toUtf8String(getUtf8CodePoints(bytes, onError));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/rlp-decode.js
function hexlifyByte(value) {
	let result = value.toString(16);
	while (result.length < 2) result = "0" + result;
	return "0x" + result;
}
function unarrayifyInteger(data, offset, length) {
	let result = 0;
	for (let i = 0; i < length; i++) result = result * 256 + data[offset + i];
	return result;
}
function _decodeChildren(data, offset, childOffset, length) {
	const result = [];
	while (childOffset < offset + 1 + length) {
		const decoded = _decode(data, childOffset);
		result.push(decoded.result);
		childOffset += decoded.consumed;
		assert(childOffset <= offset + 1 + length, "child data too short", "BUFFER_OVERRUN", {
			buffer: data,
			length,
			offset
		});
	}
	return {
		consumed: 1 + length,
		result
	};
}
function _decode(data, offset) {
	assert(data.length !== 0, "data too short", "BUFFER_OVERRUN", {
		buffer: data,
		length: 0,
		offset: 1
	});
	const checkOffset = (offset) => {
		assert(offset <= data.length, "data short segment too short", "BUFFER_OVERRUN", {
			buffer: data,
			length: data.length,
			offset
		});
	};
	if (data[offset] >= 248) {
		const lengthLength = data[offset] - 247;
		checkOffset(offset + 1 + lengthLength);
		const length = unarrayifyInteger(data, offset + 1, lengthLength);
		checkOffset(offset + 1 + lengthLength + length);
		return _decodeChildren(data, offset, offset + 1 + lengthLength, lengthLength + length);
	} else if (data[offset] >= 192) {
		const length = data[offset] - 192;
		checkOffset(offset + 1 + length);
		return _decodeChildren(data, offset, offset + 1, length);
	} else if (data[offset] >= 184) {
		const lengthLength = data[offset] - 183;
		checkOffset(offset + 1 + lengthLength);
		const length = unarrayifyInteger(data, offset + 1, lengthLength);
		checkOffset(offset + 1 + lengthLength + length);
		const result = hexlify(data.slice(offset + 1 + lengthLength, offset + 1 + lengthLength + length));
		return {
			consumed: 1 + lengthLength + length,
			result
		};
	} else if (data[offset] >= 128) {
		const length = data[offset] - 128;
		checkOffset(offset + 1 + length);
		const result = hexlify(data.slice(offset + 1, offset + 1 + length));
		return {
			consumed: 1 + length,
			result
		};
	}
	return {
		consumed: 1,
		result: hexlifyByte(data[offset])
	};
}
/**
*  Decodes %%data%% into the structured data it represents.
*/
function decodeRlp(_data) {
	const data = getBytes(_data, "data");
	const decoded = _decode(data, 0);
	assertArgument(decoded.consumed === data.length, "unexpected junk after rlp payload", "data", _data);
	return decoded.result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/rlp-encode.js
function arrayifyInteger(value) {
	const result = [];
	while (value) {
		result.unshift(value & 255);
		value >>= 8;
	}
	return result;
}
function _encode(object) {
	if (Array.isArray(object)) {
		let payload = [];
		object.forEach(function(child) {
			payload = payload.concat(_encode(child));
		});
		if (payload.length <= 55) {
			payload.unshift(192 + payload.length);
			return payload;
		}
		const length = arrayifyInteger(payload.length);
		length.unshift(247 + length.length);
		return length.concat(payload);
	}
	const data = Array.prototype.slice.call(getBytes(object, "object"));
	if (data.length === 1 && data[0] <= 127) return data;
	else if (data.length <= 55) {
		data.unshift(128 + data.length);
		return data;
	}
	const length = arrayifyInteger(data.length);
	length.unshift(183 + length.length);
	return length.concat(data);
}
const nibbles = "0123456789abcdef";
/**
*  Encodes %%object%% as an RLP-encoded [[DataHexString]].
*/
function encodeRlp(object) {
	let result = "0x";
	for (const v of _encode(object)) {
		result += nibbles[v >> 4];
		result += nibbles[v & 15];
	}
	return result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/utils/uuid.js
/**
*  Explain UUID and link to RFC here.
*
*  @_subsection: api/utils:UUID  [about-uuid]
*/
/**
*  Returns the version 4 [[link-uuid]] for the %%randomBytes%%.
*
*  @see: https://www.ietf.org/rfc/rfc4122.txt (Section 4.4)
*/
function uuidV4(randomBytes) {
	const bytes = getBytes(randomBytes, "randomBytes");
	bytes[6] = bytes[6] & 15 | 64;
	bytes[8] = bytes[8] & 63 | 128;
	const value = hexlify(bytes);
	return [
		value.substring(2, 10),
		value.substring(10, 14),
		value.substring(14, 18),
		value.substring(18, 22),
		value.substring(22, 34)
	].join("-");
}
const Padding = /* @__PURE__ */ new Uint8Array(32);
const passProperties = ["then"];
const _guard$4 = {};
const resultNames = /* @__PURE__ */ new WeakMap();
function getNames(result) {
	return resultNames.get(result);
}
function setNames(result, names) {
	resultNames.set(result, names);
}
function throwError(name, error) {
	const wrapped = /* @__PURE__ */ new Error(`deferred error during ABI decoding triggered accessing ${name}`);
	wrapped.error = error;
	throw wrapped;
}
function toObject(names, items, deep) {
	if (names.indexOf(null) >= 0) return items.map((item, index) => {
		if (item instanceof Result) return toObject(getNames(item), item, deep);
		return item;
	});
	return names.reduce((accum, name, index) => {
		let item = items.getValue(name);
		if (!(name in accum)) {
			if (deep && item instanceof Result) item = toObject(getNames(item), item, deep);
			accum[name] = item;
		}
		return accum;
	}, {});
}
/**
*  A [[Result]] is a sub-class of Array, which allows accessing any
*  of its values either positionally by its index or, if keys are
*  provided by its name.
*
*  @_docloc: api/abi
*/
var Result = class Result extends Array {
	#names;
	/**
	*  @private
	*/
	constructor(...args) {
		const guard = args[0];
		let items = args[1];
		let names = (args[2] || []).slice();
		let wrap = true;
		if (guard !== _guard$4) {
			items = args;
			names = [];
			wrap = false;
		}
		super(items.length);
		items.forEach((item, index) => {
			this[index] = item;
		});
		const nameCounts = names.reduce((accum, name) => {
			if (typeof name === "string") accum.set(name, (accum.get(name) || 0) + 1);
			return accum;
		}, /* @__PURE__ */ new Map());
		setNames(this, Object.freeze(items.map((item, index) => {
			const name = names[index];
			if (name != null && nameCounts.get(name) === 1) return name;
			return null;
		})));
		this.#names = [];
		if (this.#names == null) this.#names;
		if (!wrap) return;
		Object.freeze(this);
		const proxy = new Proxy(this, { get: (target, prop, receiver) => {
			if (typeof prop === "string") {
				if (prop.match(/^[0-9]+$/)) {
					const index = getNumber(prop, "%index");
					if (index < 0 || index >= this.length) throw new RangeError("out of result range");
					const item = target[index];
					if (item instanceof Error) throwError(`index ${index}`, item);
					return item;
				}
				if (passProperties.indexOf(prop) >= 0) return Reflect.get(target, prop, receiver);
				const value = target[prop];
				if (value instanceof Function) return function(...args) {
					return value.apply(this === receiver ? target : this, args);
				};
				else if (!(prop in target)) return target.getValue.apply(this === receiver ? target : this, [prop]);
			}
			return Reflect.get(target, prop, receiver);
		} });
		setNames(proxy, getNames(this));
		return proxy;
	}
	/**
	*  Returns the Result as a normal Array. If %%deep%%, any children
	*  which are Result objects are also converted to a normal Array.
	*
	*  This will throw if there are any outstanding deferred
	*  errors.
	*/
	toArray(deep) {
		const result = [];
		this.forEach((item, index) => {
			if (item instanceof Error) throwError(`index ${index}`, item);
			if (deep && item instanceof Result) item = item.toArray(deep);
			result.push(item);
		});
		return result;
	}
	/**
	*  Returns the Result as an Object with each name-value pair. If
	*  %%deep%%, any children which are Result objects are also
	*  converted to an Object.
	*
	*  This will throw if any value is unnamed, or if there are
	*  any outstanding deferred errors.
	*/
	toObject(deep) {
		const names = getNames(this);
		return names.reduce((accum, name, index) => {
			assert(name != null, `value at index ${index} unnamed`, "UNSUPPORTED_OPERATION", { operation: "toObject()" });
			return toObject(names, this, deep);
		}, {});
	}
	/**
	*  @_ignore
	*/
	slice(start, end) {
		if (start == null) start = 0;
		if (start < 0) {
			start += this.length;
			if (start < 0) start = 0;
		}
		if (end == null) end = this.length;
		if (end < 0) {
			end += this.length;
			if (end < 0) end = 0;
		}
		if (end > this.length) end = this.length;
		const _names = getNames(this);
		const result = [], names = [];
		for (let i = start; i < end; i++) {
			result.push(this[i]);
			names.push(_names[i]);
		}
		return new Result(_guard$4, result, names);
	}
	/**
	*  @_ignore
	*/
	filter(callback, thisArg) {
		const _names = getNames(this);
		const result = [], names = [];
		for (let i = 0; i < this.length; i++) {
			const item = this[i];
			if (item instanceof Error) throwError(`index ${i}`, item);
			if (callback.call(thisArg, item, i, this)) {
				result.push(item);
				names.push(_names[i]);
			}
		}
		return new Result(_guard$4, result, names);
	}
	/**
	*  @_ignore
	*/
	map(callback, thisArg) {
		const result = [];
		for (let i = 0; i < this.length; i++) {
			const item = this[i];
			if (item instanceof Error) throwError(`index ${i}`, item);
			result.push(callback.call(thisArg, item, i, this));
		}
		return result;
	}
	/**
	*  Returns the value for %%name%%.
	*
	*  Since it is possible to have a key whose name conflicts with
	*  a method on a [[Result]] or its superclass Array, or any
	*  JavaScript keyword, this ensures all named values are still
	*  accessible by name.
	*/
	getValue(name) {
		const index = getNames(this).indexOf(name);
		if (index === -1) return;
		const value = this[index];
		if (value instanceof Error) throwError(`property ${JSON.stringify(name)}`, value.error);
		return value;
	}
	/**
	*  Creates a new [[Result]] for %%items%% with each entry
	*  also accessible by its corresponding name in %%keys%%.
	*/
	static fromItems(items, keys) {
		return new Result(_guard$4, items, keys);
	}
};
function getValue(value) {
	let bytes = toBeArray(value);
	assert(bytes.length <= 32, "value out-of-bounds", "BUFFER_OVERRUN", {
		buffer: bytes,
		length: 32,
		offset: bytes.length
	});
	if (bytes.length !== 32) bytes = getBytesCopy(concat([Padding.slice(bytes.length % 32), bytes]));
	return bytes;
}
/**
*  @_ignore
*/
var Coder = class {
	name;
	type;
	localName;
	dynamic;
	constructor(name, type, localName, dynamic) {
		defineProperties(this, {
			name,
			type,
			localName,
			dynamic
		}, {
			name: "string",
			type: "string",
			localName: "string",
			dynamic: "boolean"
		});
	}
	_throwError(message, value) {
		assertArgument(false, message, this.localName, value);
	}
};
/**
*  @_ignore
*/
var Writer = class {
	#data;
	#dataLength;
	constructor() {
		this.#data = [];
		this.#dataLength = 0;
	}
	get data() {
		return concat(this.#data);
	}
	get length() {
		return this.#dataLength;
	}
	#writeData(data) {
		this.#data.push(data);
		this.#dataLength += data.length;
		return data.length;
	}
	appendWriter(writer) {
		return this.#writeData(getBytesCopy(writer.data));
	}
	writeBytes(value) {
		let bytes = getBytesCopy(value);
		const paddingOffset = bytes.length % 32;
		if (paddingOffset) bytes = getBytesCopy(concat([bytes, Padding.slice(paddingOffset)]));
		return this.#writeData(bytes);
	}
	writeValue(value) {
		return this.#writeData(getValue(value));
	}
	writeUpdatableValue() {
		const offset = this.#data.length;
		this.#data.push(Padding);
		this.#dataLength += 32;
		return (value) => {
			this.#data[offset] = getValue(value);
		};
	}
};
/**
*  @_ignore
*/
var Reader = class Reader {
	allowLoose;
	#data;
	#offset;
	#bytesRead;
	#parent;
	#maxInflation;
	constructor(data, allowLoose, maxInflation) {
		defineProperties(this, { allowLoose: !!allowLoose });
		this.#data = getBytesCopy(data);
		this.#bytesRead = 0;
		this.#parent = null;
		this.#maxInflation = maxInflation != null ? maxInflation : 1024;
		this.#offset = 0;
	}
	get data() {
		return hexlify(this.#data);
	}
	get dataLength() {
		return this.#data.length;
	}
	get consumed() {
		return this.#offset;
	}
	get bytes() {
		return new Uint8Array(this.#data);
	}
	#incrementBytesRead(count) {
		if (this.#parent) return this.#parent.#incrementBytesRead(count);
		this.#bytesRead += count;
		assert(this.#maxInflation < 1 || this.#bytesRead <= this.#maxInflation * this.dataLength, `compressed ABI data exceeds inflation ratio of ${this.#maxInflation} ( see: https:/\/github.com/ethers-io/ethers.js/issues/4537 )`, "BUFFER_OVERRUN", {
			buffer: getBytesCopy(this.#data),
			offset: this.#offset,
			length: count,
			info: {
				bytesRead: this.#bytesRead,
				dataLength: this.dataLength
			}
		});
	}
	#peekBytes(offset, length, loose) {
		let alignedLength = Math.ceil(length / 32) * 32;
		if (this.#offset + alignedLength > this.#data.length) {
			if (this.allowLoose && loose && this.#offset + length <= this.#data.length) alignedLength = length;
			else assert(false, "data out-of-bounds", "BUFFER_OVERRUN", {
				buffer: getBytesCopy(this.#data),
				length: this.#data.length,
				offset: this.#offset + alignedLength
			});
		}
		return this.#data.slice(this.#offset, this.#offset + alignedLength);
	}
	subReader(offset) {
		const reader = new Reader(this.#data.slice(this.#offset + offset), this.allowLoose, this.#maxInflation);
		reader.#parent = this;
		return reader;
	}
	readBytes(length, loose) {
		let bytes = this.#peekBytes(0, length, !!loose);
		this.#incrementBytesRead(length);
		this.#offset += bytes.length;
		return bytes.slice(0, length);
	}
	readValue() {
		return toBigInt(this.readBytes(32));
	}
	readIndex() {
		return toNumber(this.readBytes(32));
	}
};
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/_assert.js
function number(n) {
	if (!Number.isSafeInteger(n) || n < 0) throw new Error(`Wrong positive integer: ${n}`);
}
function bytes(b, ...lengths) {
	if (!(b instanceof Uint8Array)) throw new Error("Expected Uint8Array");
	if (lengths.length > 0 && !lengths.includes(b.length)) throw new Error(`Expected Uint8Array of length ${lengths}, not of length=${b.length}`);
}
function hash(hash) {
	if (typeof hash !== "function" || typeof hash.create !== "function") throw new Error("Hash should be wrapped by utils.wrapConstructor");
	number(hash.outputLen);
	number(hash.blockLen);
}
function exists(instance, checkFinished = true) {
	if (instance.destroyed) throw new Error("Hash instance has been destroyed");
	if (checkFinished && instance.finished) throw new Error("Hash#digest() has already been called");
}
function output(out, instance) {
	bytes(out);
	const min = instance.outputLen;
	if (out.length < min) throw new Error(`digestInto() expects output buffer of length at least ${min}`);
}
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/crypto.js
const crypto$1 = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/utils.js
/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const u8a$1 = (a) => a instanceof Uint8Array;
const u32 = (arr) => new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
const createView = (arr) => new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
const rotr = (word, shift) => word << 32 - shift | word >>> shift;
if (!(new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)) throw new Error("Non little-endian hardware is not supported");
const nextTick = async () => {};
async function asyncLoop(iters, tick, cb) {
	let ts = Date.now();
	for (let i = 0; i < iters; i++) {
		cb(i);
		const diff = Date.now() - ts;
		if (diff >= 0 && diff < tick) continue;
		await /* @__PURE__ */ nextTick();
		ts += diff;
	}
}
/**
* @example utf8ToBytes('abc') // new Uint8Array([97, 98, 99])
*/
function utf8ToBytes$1(str) {
	if (typeof str !== "string") throw new Error(`utf8ToBytes expected string, got ${typeof str}`);
	return new Uint8Array(new TextEncoder().encode(str));
}
/**
* Normalizes (non-hex) string or Uint8Array to Uint8Array.
* Warning: when Uint8Array is passed, it would NOT get copied.
* Keep in mind for future mutable operations.
*/
function toBytes(data) {
	if (typeof data === "string") data = utf8ToBytes$1(data);
	if (!u8a$1(data)) throw new Error(`expected Uint8Array, got ${typeof data}`);
	return data;
}
/**
* Copies several Uint8Arrays into one.
*/
function concatBytes$1(...arrays) {
	const r = new Uint8Array(arrays.reduce((sum, a) => sum + a.length, 0));
	let pad = 0;
	arrays.forEach((a) => {
		if (!u8a$1(a)) throw new Error("Uint8Array expected");
		r.set(a, pad);
		pad += a.length;
	});
	return r;
}
var Hash = class {
	clone() {
		return this._cloneInto();
	}
};
const toStr = {}.toString;
function checkOpts(defaults, opts) {
	if (opts !== void 0 && toStr.call(opts) !== "[object Object]") throw new Error("Options should be object or undefined");
	return Object.assign(defaults, opts);
}
function wrapConstructor(hashCons) {
	const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
	const tmp = hashCons();
	hashC.outputLen = tmp.outputLen;
	hashC.blockLen = tmp.blockLen;
	hashC.create = () => hashCons();
	return hashC;
}
/**
* Secure PRNG. Uses `crypto.getRandomValues`, which defers to OS.
*/
function randomBytes$2(bytesLength = 32) {
	if (crypto$1 && typeof crypto$1.getRandomValues === "function") return crypto$1.getRandomValues(new Uint8Array(bytesLength));
	throw new Error("crypto.getRandomValues must be defined");
}
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/hmac.js
var HMAC = class extends Hash {
	constructor(hash$2, _key) {
		super();
		this.finished = false;
		this.destroyed = false;
		hash(hash$2);
		const key = toBytes(_key);
		this.iHash = hash$2.create();
		if (typeof this.iHash.update !== "function") throw new Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen;
		this.outputLen = this.iHash.outputLen;
		const blockLen = this.blockLen;
		const pad = new Uint8Array(blockLen);
		pad.set(key.length > blockLen ? hash$2.create().update(key).digest() : key);
		for (let i = 0; i < pad.length; i++) pad[i] ^= 54;
		this.iHash.update(pad);
		this.oHash = hash$2.create();
		for (let i = 0; i < pad.length; i++) pad[i] ^= 106;
		this.oHash.update(pad);
		pad.fill(0);
	}
	update(buf) {
		exists(this);
		this.iHash.update(buf);
		return this;
	}
	digestInto(out) {
		exists(this);
		bytes(out, this.outputLen);
		this.finished = true;
		this.iHash.digestInto(out);
		this.oHash.update(out);
		this.oHash.digestInto(out);
		this.destroy();
	}
	digest() {
		const out = new Uint8Array(this.oHash.outputLen);
		this.digestInto(out);
		return out;
	}
	_cloneInto(to) {
		to || (to = Object.create(Object.getPrototypeOf(this), {}));
		const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
		to = to;
		to.finished = finished;
		to.destroyed = destroyed;
		to.blockLen = blockLen;
		to.outputLen = outputLen;
		to.oHash = oHash._cloneInto(to.oHash);
		to.iHash = iHash._cloneInto(to.iHash);
		return to;
	}
	destroy() {
		this.destroyed = true;
		this.oHash.destroy();
		this.iHash.destroy();
	}
};
/**
* HMAC: RFC2104 message authentication code.
* @param hash - function that would be used e.g. sha256
* @param key - message key
* @param message - message data
*/
const hmac = (hash, key, message) => new HMAC(hash, key).update(message).digest();
hmac.create = (hash, key) => new HMAC(hash, key);
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/pbkdf2.js
function pbkdf2Init(hash$1, _password, _salt, _opts) {
	hash(hash$1);
	const { c, dkLen, asyncTick } = checkOpts({
		dkLen: 32,
		asyncTick: 10
	}, _opts);
	number(c);
	number(dkLen);
	number(asyncTick);
	if (c < 1) throw new Error("PBKDF2: iterations (c) should be >= 1");
	const password = toBytes(_password);
	const salt = toBytes(_salt);
	const DK = new Uint8Array(dkLen);
	const PRF = hmac.create(hash$1, password);
	return {
		c,
		dkLen,
		asyncTick,
		DK,
		PRF,
		PRFSalt: PRF._cloneInto().update(salt)
	};
}
function pbkdf2Output(PRF, PRFSalt, DK, prfW, u) {
	PRF.destroy();
	PRFSalt.destroy();
	if (prfW) prfW.destroy();
	u.fill(0);
	return DK;
}
/**
* PBKDF2-HMAC: RFC 2898 key derivation function
* @param hash - hash function that would be used e.g. sha256
* @param password - password from which a derived key is generated
* @param salt - cryptographic salt
* @param opts - {c, dkLen} where c is work factor and dkLen is output message size
*/
function pbkdf2$1(hash, password, salt, opts) {
	const { c, dkLen, DK, PRF, PRFSalt } = pbkdf2Init(hash, password, salt, opts);
	let prfW;
	const arr = /* @__PURE__ */ new Uint8Array(4);
	const view = createView(arr);
	const u = new Uint8Array(PRF.outputLen);
	for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += PRF.outputLen) {
		const Ti = DK.subarray(pos, pos + PRF.outputLen);
		view.setInt32(0, ti, false);
		(prfW = PRFSalt._cloneInto(prfW)).update(arr).digestInto(u);
		Ti.set(u.subarray(0, Ti.length));
		for (let ui = 1; ui < c; ui++) {
			PRF._cloneInto(prfW).update(u).digestInto(u);
			for (let i = 0; i < Ti.length; i++) Ti[i] ^= u[i];
		}
	}
	return pbkdf2Output(PRF, PRFSalt, DK, prfW, u);
}
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/_sha2.js
function setBigUint64(view, byteOffset, value, isLE) {
	if (typeof view.setBigUint64 === "function") return view.setBigUint64(byteOffset, value, isLE);
	const _32n = BigInt(32);
	const _u32_max = BigInt(0xffffffff);
	const wh = Number(value >> _32n & _u32_max);
	const wl = Number(value & _u32_max);
	const h = isLE ? 4 : 0;
	const l = isLE ? 0 : 4;
	view.setUint32(byteOffset + h, wh, isLE);
	view.setUint32(byteOffset + l, wl, isLE);
}
var SHA2 = class extends Hash {
	constructor(blockLen, outputLen, padOffset, isLE) {
		super();
		this.blockLen = blockLen;
		this.outputLen = outputLen;
		this.padOffset = padOffset;
		this.isLE = isLE;
		this.finished = false;
		this.length = 0;
		this.pos = 0;
		this.destroyed = false;
		this.buffer = new Uint8Array(blockLen);
		this.view = createView(this.buffer);
	}
	update(data) {
		exists(this);
		const { view, buffer, blockLen } = this;
		data = toBytes(data);
		const len = data.length;
		for (let pos = 0; pos < len;) {
			const take = Math.min(blockLen - this.pos, len - pos);
			if (take === blockLen) {
				const dataView = createView(data);
				for (; blockLen <= len - pos; pos += blockLen) this.process(dataView, pos);
				continue;
			}
			buffer.set(data.subarray(pos, pos + take), this.pos);
			this.pos += take;
			pos += take;
			if (this.pos === blockLen) {
				this.process(view, 0);
				this.pos = 0;
			}
		}
		this.length += data.length;
		this.roundClean();
		return this;
	}
	digestInto(out) {
		exists(this);
		output(out, this);
		this.finished = true;
		const { buffer, view, blockLen, isLE } = this;
		let { pos } = this;
		buffer[pos++] = 128;
		this.buffer.subarray(pos).fill(0);
		if (this.padOffset > blockLen - pos) {
			this.process(view, 0);
			pos = 0;
		}
		for (let i = pos; i < blockLen; i++) buffer[i] = 0;
		setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE);
		this.process(view, 0);
		const oview = createView(out);
		const len = this.outputLen;
		if (len % 4) throw new Error("_sha2: outputLen should be aligned to 32bit");
		const outLen = len / 4;
		const state = this.get();
		if (outLen > state.length) throw new Error("_sha2: outputLen bigger than state");
		for (let i = 0; i < outLen; i++) oview.setUint32(4 * i, state[i], isLE);
	}
	digest() {
		const { buffer, outputLen } = this;
		this.digestInto(buffer);
		const res = buffer.slice(0, outputLen);
		this.destroy();
		return res;
	}
	_cloneInto(to) {
		to || (to = new this.constructor());
		to.set(...this.get());
		const { blockLen, buffer, length, finished, destroyed, pos } = this;
		to.length = length;
		to.pos = pos;
		to.finished = finished;
		to.destroyed = destroyed;
		if (length % blockLen) to.buffer.set(buffer);
		return to;
	}
};
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/sha256.js
const Chi = (a, b, c) => a & b ^ ~a & c;
const Maj = (a, b, c) => a & b ^ a & c ^ b & c;
const SHA256_K = /* @__PURE__ */ new Uint32Array([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]);
const IV = /* @__PURE__ */ new Uint32Array([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]);
const SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA256 = class extends SHA2 {
	constructor() {
		super(64, 32, 8, false);
		this.A = IV[0] | 0;
		this.B = IV[1] | 0;
		this.C = IV[2] | 0;
		this.D = IV[3] | 0;
		this.E = IV[4] | 0;
		this.F = IV[5] | 0;
		this.G = IV[6] | 0;
		this.H = IV[7] | 0;
	}
	get() {
		const { A, B, C, D, E, F, G, H } = this;
		return [
			A,
			B,
			C,
			D,
			E,
			F,
			G,
			H
		];
	}
	set(A, B, C, D, E, F, G, H) {
		this.A = A | 0;
		this.B = B | 0;
		this.C = C | 0;
		this.D = D | 0;
		this.E = E | 0;
		this.F = F | 0;
		this.G = G | 0;
		this.H = H | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) SHA256_W[i] = view.getUint32(offset, false);
		for (let i = 16; i < 64; i++) {
			const W15 = SHA256_W[i - 15];
			const W2 = SHA256_W[i - 2];
			const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
			const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
			SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
		}
		let { A, B, C, D, E, F, G, H } = this;
		for (let i = 0; i < 64; i++) {
			const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
			const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
			const T2 = (rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22)) + Maj(A, B, C) | 0;
			H = G;
			G = F;
			F = E;
			E = D + T1 | 0;
			D = C;
			C = B;
			B = A;
			A = T1 + T2 | 0;
		}
		A = A + this.A | 0;
		B = B + this.B | 0;
		C = C + this.C | 0;
		D = D + this.D | 0;
		E = E + this.E | 0;
		F = F + this.F | 0;
		G = G + this.G | 0;
		H = H + this.H | 0;
		this.set(A, B, C, D, E, F, G, H);
	}
	roundClean() {
		SHA256_W.fill(0);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0);
		this.buffer.fill(0);
	}
};
/**
* SHA2-256 hash function
* @param message - data that would be hashed
*/
const sha256$1 = /* @__PURE__ */ wrapConstructor(() => new SHA256());
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/_u64.js
const U32_MASK64 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
const _32n = /* @__PURE__ */ BigInt(32);
function fromBig(n, le = false) {
	if (le) return {
		h: Number(n & U32_MASK64),
		l: Number(n >> _32n & U32_MASK64)
	};
	return {
		h: Number(n >> _32n & U32_MASK64) | 0,
		l: Number(n & U32_MASK64) | 0
	};
}
function split(lst, le = false) {
	let Ah = new Uint32Array(lst.length);
	let Al = new Uint32Array(lst.length);
	for (let i = 0; i < lst.length; i++) {
		const { h, l } = fromBig(lst[i], le);
		[Ah[i], Al[i]] = [h, l];
	}
	return [Ah, Al];
}
const toBig = (h, l) => BigInt(h >>> 0) << _32n | BigInt(l >>> 0);
const shrSH = (h, _l, s) => h >>> s;
const shrSL = (h, l, s) => h << 32 - s | l >>> s;
const rotrSH = (h, l, s) => h >>> s | l << 32 - s;
const rotrSL = (h, l, s) => h << 32 - s | l >>> s;
const rotrBH = (h, l, s) => h << 64 - s | l >>> s - 32;
const rotrBL = (h, l, s) => h >>> s - 32 | l << 64 - s;
const rotr32H = (_h, l) => l;
const rotr32L = (h, _l) => h;
const rotlSH = (h, l, s) => h << s | l >>> 32 - s;
const rotlSL = (h, l, s) => l << s | h >>> 32 - s;
const rotlBH = (h, l, s) => l << s - 32 | h >>> 64 - s;
const rotlBL = (h, l, s) => h << s - 32 | l >>> 64 - s;
function add(Ah, Al, Bh, Bl) {
	const l = (Al >>> 0) + (Bl >>> 0);
	return {
		h: Ah + Bh + (l / 2 ** 32 | 0) | 0,
		l: l | 0
	};
}
const add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
const add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
const add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
const add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
const add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
const add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;
const u64 = {
	fromBig,
	split,
	toBig,
	shrSH,
	shrSL,
	rotrSH,
	rotrSL,
	rotrBH,
	rotrBL,
	rotr32H,
	rotr32L,
	rotlSH,
	rotlSL,
	rotlBH,
	rotlBL,
	add,
	add3L,
	add3H,
	add4L,
	add4H,
	add5H,
	add5L
};
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/sha512.js
const [SHA512_Kh, SHA512_Kl] = /* @__PURE__ */ (() => u64.split([
	"0x428a2f98d728ae22",
	"0x7137449123ef65cd",
	"0xb5c0fbcfec4d3b2f",
	"0xe9b5dba58189dbbc",
	"0x3956c25bf348b538",
	"0x59f111f1b605d019",
	"0x923f82a4af194f9b",
	"0xab1c5ed5da6d8118",
	"0xd807aa98a3030242",
	"0x12835b0145706fbe",
	"0x243185be4ee4b28c",
	"0x550c7dc3d5ffb4e2",
	"0x72be5d74f27b896f",
	"0x80deb1fe3b1696b1",
	"0x9bdc06a725c71235",
	"0xc19bf174cf692694",
	"0xe49b69c19ef14ad2",
	"0xefbe4786384f25e3",
	"0x0fc19dc68b8cd5b5",
	"0x240ca1cc77ac9c65",
	"0x2de92c6f592b0275",
	"0x4a7484aa6ea6e483",
	"0x5cb0a9dcbd41fbd4",
	"0x76f988da831153b5",
	"0x983e5152ee66dfab",
	"0xa831c66d2db43210",
	"0xb00327c898fb213f",
	"0xbf597fc7beef0ee4",
	"0xc6e00bf33da88fc2",
	"0xd5a79147930aa725",
	"0x06ca6351e003826f",
	"0x142929670a0e6e70",
	"0x27b70a8546d22ffc",
	"0x2e1b21385c26c926",
	"0x4d2c6dfc5ac42aed",
	"0x53380d139d95b3df",
	"0x650a73548baf63de",
	"0x766a0abb3c77b2a8",
	"0x81c2c92e47edaee6",
	"0x92722c851482353b",
	"0xa2bfe8a14cf10364",
	"0xa81a664bbc423001",
	"0xc24b8b70d0f89791",
	"0xc76c51a30654be30",
	"0xd192e819d6ef5218",
	"0xd69906245565a910",
	"0xf40e35855771202a",
	"0x106aa07032bbd1b8",
	"0x19a4c116b8d2d0c8",
	"0x1e376c085141ab53",
	"0x2748774cdf8eeb99",
	"0x34b0bcb5e19b48a8",
	"0x391c0cb3c5c95a63",
	"0x4ed8aa4ae3418acb",
	"0x5b9cca4f7763e373",
	"0x682e6ff3d6b2b8a3",
	"0x748f82ee5defb2fc",
	"0x78a5636f43172f60",
	"0x84c87814a1f0ab72",
	"0x8cc702081a6439ec",
	"0x90befffa23631e28",
	"0xa4506cebde82bde9",
	"0xbef9a3f7b2c67915",
	"0xc67178f2e372532b",
	"0xca273eceea26619c",
	"0xd186b8c721c0c207",
	"0xeada7dd6cde0eb1e",
	"0xf57d4f7fee6ed178",
	"0x06f067aa72176fba",
	"0x0a637dc5a2c898a6",
	"0x113f9804bef90dae",
	"0x1b710b35131c471b",
	"0x28db77f523047d84",
	"0x32caab7b40c72493",
	"0x3c9ebe0a15c9bebc",
	"0x431d67c49c100d4c",
	"0x4cc5d4becb3e42b6",
	"0x597f299cfc657e2a",
	"0x5fcb6fab3ad6faec",
	"0x6c44198c4a475817"
].map((n) => BigInt(n))))();
const SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
const SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
var SHA512 = class extends SHA2 {
	constructor() {
		super(128, 64, 16, false);
		this.Ah = 0x6a09e667;
		this.Al = -0xc4336f8;
		this.Bh = -0x4498517b;
		this.Bl = -0x7b3558c5;
		this.Ch = 0x3c6ef372;
		this.Cl = -23791573;
		this.Dh = -0x5ab00ac6;
		this.Dl = 0x5f1d36f1;
		this.Eh = 0x510e527f;
		this.El = -0x52197d2f;
		this.Fh = -0x64fa9774;
		this.Fl = 725511199;
		this.Gh = 528734635;
		this.Gl = -79577749;
		this.Hh = 0x5be0cd19;
		this.Hl = 327033209;
	}
	get() {
		const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		return [
			Ah,
			Al,
			Bh,
			Bl,
			Ch,
			Cl,
			Dh,
			Dl,
			Eh,
			El,
			Fh,
			Fl,
			Gh,
			Gl,
			Hh,
			Hl
		];
	}
	set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
		this.Ah = Ah | 0;
		this.Al = Al | 0;
		this.Bh = Bh | 0;
		this.Bl = Bl | 0;
		this.Ch = Ch | 0;
		this.Cl = Cl | 0;
		this.Dh = Dh | 0;
		this.Dl = Dl | 0;
		this.Eh = Eh | 0;
		this.El = El | 0;
		this.Fh = Fh | 0;
		this.Fl = Fl | 0;
		this.Gh = Gh | 0;
		this.Gl = Gl | 0;
		this.Hh = Hh | 0;
		this.Hl = Hl | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) {
			SHA512_W_H[i] = view.getUint32(offset);
			SHA512_W_L[i] = view.getUint32(offset += 4);
		}
		for (let i = 16; i < 80; i++) {
			const W15h = SHA512_W_H[i - 15] | 0;
			const W15l = SHA512_W_L[i - 15] | 0;
			const s0h = u64.rotrSH(W15h, W15l, 1) ^ u64.rotrSH(W15h, W15l, 8) ^ u64.shrSH(W15h, W15l, 7);
			const s0l = u64.rotrSL(W15h, W15l, 1) ^ u64.rotrSL(W15h, W15l, 8) ^ u64.shrSL(W15h, W15l, 7);
			const W2h = SHA512_W_H[i - 2] | 0;
			const W2l = SHA512_W_L[i - 2] | 0;
			const s1h = u64.rotrSH(W2h, W2l, 19) ^ u64.rotrBH(W2h, W2l, 61) ^ u64.shrSH(W2h, W2l, 6);
			const s1l = u64.rotrSL(W2h, W2l, 19) ^ u64.rotrBL(W2h, W2l, 61) ^ u64.shrSL(W2h, W2l, 6);
			const SUMl = u64.add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
			const SUMh = u64.add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
			SHA512_W_H[i] = SUMh | 0;
			SHA512_W_L[i] = SUMl | 0;
		}
		let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
		for (let i = 0; i < 80; i++) {
			const sigma1h = u64.rotrSH(Eh, El, 14) ^ u64.rotrSH(Eh, El, 18) ^ u64.rotrBH(Eh, El, 41);
			const sigma1l = u64.rotrSL(Eh, El, 14) ^ u64.rotrSL(Eh, El, 18) ^ u64.rotrBL(Eh, El, 41);
			const CHIh = Eh & Fh ^ ~Eh & Gh;
			const CHIl = El & Fl ^ ~El & Gl;
			const T1ll = u64.add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
			const T1h = u64.add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
			const T1l = T1ll | 0;
			const sigma0h = u64.rotrSH(Ah, Al, 28) ^ u64.rotrBH(Ah, Al, 34) ^ u64.rotrBH(Ah, Al, 39);
			const sigma0l = u64.rotrSL(Ah, Al, 28) ^ u64.rotrBL(Ah, Al, 34) ^ u64.rotrBL(Ah, Al, 39);
			const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
			const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
			Hh = Gh | 0;
			Hl = Gl | 0;
			Gh = Fh | 0;
			Gl = Fl | 0;
			Fh = Eh | 0;
			Fl = El | 0;
			({h: Eh, l: El} = u64.add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
			Dh = Ch | 0;
			Dl = Cl | 0;
			Ch = Bh | 0;
			Cl = Bl | 0;
			Bh = Ah | 0;
			Bl = Al | 0;
			const All = u64.add3L(T1l, sigma0l, MAJl);
			Ah = u64.add3H(All, T1h, sigma0h, MAJh);
			Al = All | 0;
		}
		({h: Ah, l: Al} = u64.add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
		({h: Bh, l: Bl} = u64.add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
		({h: Ch, l: Cl} = u64.add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
		({h: Dh, l: Dl} = u64.add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
		({h: Eh, l: El} = u64.add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
		({h: Fh, l: Fl} = u64.add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
		({h: Gh, l: Gl} = u64.add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
		({h: Hh, l: Hl} = u64.add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
		this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
	}
	roundClean() {
		SHA512_W_H.fill(0);
		SHA512_W_L.fill(0);
	}
	destroy() {
		this.buffer.fill(0);
		this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
};
const sha512$1 = /* @__PURE__ */ wrapConstructor(() => new SHA512());
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/crypto-browser.js
function getGlobal() {
	if (typeof self !== "undefined") return self;
	if (typeof window !== "undefined") return window;
	if (typeof global !== "undefined") return global;
	throw new Error("unable to locate global object");
}
const anyGlobal = getGlobal();
const crypto = anyGlobal.crypto || anyGlobal.msCrypto;
function createHash(algo) {
	switch (algo) {
		case "sha256": return sha256$1.create();
		case "sha512": return sha512$1.create();
	}
	assertArgument(false, "invalid hashing algorithm name", "algorithm", algo);
}
function createHmac(_algo, key) {
	const algo = {
		sha256: sha256$1,
		sha512: sha512$1
	}[_algo];
	assertArgument(algo != null, "invalid hmac algorithm", "algorithm", _algo);
	return hmac.create(algo, key);
}
function pbkdf2Sync(password, salt, iterations, keylen, _algo) {
	const algo = {
		sha256: sha256$1,
		sha512: sha512$1
	}[_algo];
	assertArgument(algo != null, "invalid pbkdf2 algorithm", "algorithm", _algo);
	return pbkdf2$1(algo, password, salt, {
		c: iterations,
		dkLen: keylen
	});
}
function randomBytes$1(length) {
	assert(crypto != null, "platform does not support secure random numbers", "UNSUPPORTED_OPERATION", { operation: "randomBytes" });
	assertArgument(Number.isInteger(length) && length > 0 && length <= 1024, "invalid length", "length", length);
	const result = new Uint8Array(length);
	crypto.getRandomValues(result);
	return result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/hmac.js
/**
*  An **HMAC** enables verification that a given key was used
*  to authenticate a payload.
*
*  See: [[link-wiki-hmac]]
*
*  @_subsection: api/crypto:HMAC  [about-hmac]
*/
let locked$4 = false;
const _computeHmac = function(algorithm, key, data) {
	return createHmac(algorithm, key).update(data).digest();
};
let __computeHmac = _computeHmac;
/**
*  Return the HMAC for %%data%% using the %%key%% key with the underlying
*  %%algo%% used for compression.
*
*  @example:
*    key = id("some-secret")
*
*    // Compute the HMAC
*    computeHmac("sha256", key, "0x1337")
*    //_result:
*
*    // To compute the HMAC of UTF-8 data, the data must be
*    // converted to UTF-8 bytes
*    computeHmac("sha256", key, toUtf8Bytes("Hello World"))
*    //_result:
*
*/
function computeHmac(algorithm, _key, _data) {
	const key = getBytes(_key, "key");
	const data = getBytes(_data, "data");
	return hexlify(__computeHmac(algorithm, key, data));
}
computeHmac._ = _computeHmac;
computeHmac.lock = function() {
	locked$4 = true;
};
computeHmac.register = function(func) {
	if (locked$4) throw new Error("computeHmac is locked");
	__computeHmac = func;
};
Object.freeze(computeHmac);
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/sha3.js
const [SHA3_PI, SHA3_ROTL, _SHA3_IOTA] = [
	[],
	[],
	[]
];
const _0n$4 = /* @__PURE__ */ BigInt(0);
const _1n$5 = /* @__PURE__ */ BigInt(1);
const _2n$3 = /* @__PURE__ */ BigInt(2);
const _7n = /* @__PURE__ */ BigInt(7);
const _256n = /* @__PURE__ */ BigInt(256);
const _0x71n = /* @__PURE__ */ BigInt(113);
for (let round = 0, R = _1n$5, x = 1, y = 0; round < 24; round++) {
	[x, y] = [y, (2 * x + 3 * y) % 5];
	SHA3_PI.push(2 * (5 * y + x));
	SHA3_ROTL.push((round + 1) * (round + 2) / 2 % 64);
	let t = _0n$4;
	for (let j = 0; j < 7; j++) {
		R = (R << _1n$5 ^ (R >> _7n) * _0x71n) % _256n;
		if (R & _2n$3) t ^= _1n$5 << (_1n$5 << /* @__PURE__ */ BigInt(j)) - _1n$5;
	}
	_SHA3_IOTA.push(t);
}
const [SHA3_IOTA_H, SHA3_IOTA_L] = /* @__PURE__ */ split(_SHA3_IOTA, true);
const rotlH = (h, l, s) => s > 32 ? rotlBH(h, l, s) : rotlSH(h, l, s);
const rotlL = (h, l, s) => s > 32 ? rotlBL(h, l, s) : rotlSL(h, l, s);
function keccakP(s, rounds = 24) {
	const B = /* @__PURE__ */ new Uint32Array(10);
	for (let round = 24 - rounds; round < 24; round++) {
		for (let x = 0; x < 10; x++) B[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40];
		for (let x = 0; x < 10; x += 2) {
			const idx1 = (x + 8) % 10;
			const idx0 = (x + 2) % 10;
			const B0 = B[idx0];
			const B1 = B[idx0 + 1];
			const Th = rotlH(B0, B1, 1) ^ B[idx1];
			const Tl = rotlL(B0, B1, 1) ^ B[idx1 + 1];
			for (let y = 0; y < 50; y += 10) {
				s[x + y] ^= Th;
				s[x + y + 1] ^= Tl;
			}
		}
		let curH = s[2];
		let curL = s[3];
		for (let t = 0; t < 24; t++) {
			const shift = SHA3_ROTL[t];
			const Th = rotlH(curH, curL, shift);
			const Tl = rotlL(curH, curL, shift);
			const PI = SHA3_PI[t];
			curH = s[PI];
			curL = s[PI + 1];
			s[PI] = Th;
			s[PI + 1] = Tl;
		}
		for (let y = 0; y < 50; y += 10) {
			for (let x = 0; x < 10; x++) B[x] = s[y + x];
			for (let x = 0; x < 10; x++) s[y + x] ^= ~B[(x + 2) % 10] & B[(x + 4) % 10];
		}
		s[0] ^= SHA3_IOTA_H[round];
		s[1] ^= SHA3_IOTA_L[round];
	}
	B.fill(0);
}
var Keccak = class Keccak extends Hash {
	constructor(blockLen, suffix, outputLen, enableXOF = false, rounds = 24) {
		super();
		this.blockLen = blockLen;
		this.suffix = suffix;
		this.outputLen = outputLen;
		this.enableXOF = enableXOF;
		this.rounds = rounds;
		this.pos = 0;
		this.posOut = 0;
		this.finished = false;
		this.destroyed = false;
		number(outputLen);
		if (0 >= this.blockLen || this.blockLen >= 200) throw new Error("Sha3 supports only keccak-f1600 function");
		this.state = /* @__PURE__ */ new Uint8Array(200);
		this.state32 = u32(this.state);
	}
	keccak() {
		keccakP(this.state32, this.rounds);
		this.posOut = 0;
		this.pos = 0;
	}
	update(data) {
		exists(this);
		const { blockLen, state } = this;
		data = toBytes(data);
		const len = data.length;
		for (let pos = 0; pos < len;) {
			const take = Math.min(blockLen - this.pos, len - pos);
			for (let i = 0; i < take; i++) state[this.pos++] ^= data[pos++];
			if (this.pos === blockLen) this.keccak();
		}
		return this;
	}
	finish() {
		if (this.finished) return;
		this.finished = true;
		const { state, suffix, pos, blockLen } = this;
		state[pos] ^= suffix;
		if ((suffix & 128) !== 0 && pos === blockLen - 1) this.keccak();
		state[blockLen - 1] ^= 128;
		this.keccak();
	}
	writeInto(out) {
		exists(this, false);
		bytes(out);
		this.finish();
		const bufferOut = this.state;
		const { blockLen } = this;
		for (let pos = 0, len = out.length; pos < len;) {
			if (this.posOut >= blockLen) this.keccak();
			const take = Math.min(blockLen - this.posOut, len - pos);
			out.set(bufferOut.subarray(this.posOut, this.posOut + take), pos);
			this.posOut += take;
			pos += take;
		}
		return out;
	}
	xofInto(out) {
		if (!this.enableXOF) throw new Error("XOF is not possible for this instance");
		return this.writeInto(out);
	}
	xof(bytes) {
		number(bytes);
		return this.xofInto(new Uint8Array(bytes));
	}
	digestInto(out) {
		output(out, this);
		if (this.finished) throw new Error("digest() was already called");
		this.writeInto(out);
		this.destroy();
		return out;
	}
	digest() {
		return this.digestInto(new Uint8Array(this.outputLen));
	}
	destroy() {
		this.destroyed = true;
		this.state.fill(0);
	}
	_cloneInto(to) {
		const { blockLen, suffix, outputLen, rounds, enableXOF } = this;
		to || (to = new Keccak(blockLen, suffix, outputLen, enableXOF, rounds));
		to.state32.set(this.state32);
		to.pos = this.pos;
		to.posOut = this.posOut;
		to.finished = this.finished;
		to.rounds = rounds;
		to.suffix = suffix;
		to.outputLen = outputLen;
		to.enableXOF = enableXOF;
		to.destroyed = this.destroyed;
		return to;
	}
};
const gen = (suffix, blockLen, outputLen) => wrapConstructor(() => new Keccak(blockLen, suffix, outputLen));
/**
* keccak-256 hash function. Different from SHA3-256.
* @param message - that would be hashed
*/
const keccak_256 = /* @__PURE__ */ gen(1, 136, 32);
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/keccak.js
/**
*  Cryptographic hashing functions
*
*  @_subsection: api/crypto:Hash Functions [about-crypto-hashing]
*/
let locked$3 = false;
const _keccak256 = function(data) {
	return keccak_256(data);
};
let __keccak256 = _keccak256;
/**
*  Compute the cryptographic KECCAK256 hash of %%data%%.
*
*  The %%data%% **must** be a data representation, to compute the
*  hash of UTF-8 data use the [[id]] function.
*
*  @returns DataHexstring
*  @example:
*    keccak256("0x")
*    //_result:
*
*    keccak256("0x1337")
*    //_result:
*
*    keccak256(new Uint8Array([ 0x13, 0x37 ]))
*    //_result:
*
*    // Strings are assumed to be DataHexString, otherwise it will
*    // throw. To hash UTF-8 data, see the note above.
*    keccak256("Hello World")
*    //_error:
*/
function keccak256(_data) {
	const data = getBytes(_data, "data");
	return hexlify(__keccak256(data));
}
keccak256._ = _keccak256;
keccak256.lock = function() {
	locked$3 = true;
};
keccak256.register = function(func) {
	if (locked$3) throw new TypeError("keccak256 is locked");
	__keccak256 = func;
};
Object.freeze(keccak256);
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/ripemd160.js
const Rho = /* @__PURE__ */ new Uint8Array([
	7,
	4,
	13,
	1,
	10,
	6,
	15,
	3,
	12,
	0,
	9,
	5,
	2,
	14,
	11,
	8
]);
const Id = /* @__PURE__ */ Uint8Array.from({ length: 16 }, (_, i) => i);
const Pi = /* @__PURE__ */ Id.map((i) => (9 * i + 5) % 16);
let idxL = [Id];
let idxR = [Pi];
for (let i = 0; i < 4; i++) for (let j of [idxL, idxR]) j.push(j[i].map((k) => Rho[k]));
const shifts = /* @__PURE__ */ [
	[
		11,
		14,
		15,
		12,
		5,
		8,
		7,
		9,
		11,
		13,
		14,
		15,
		6,
		7,
		9,
		8
	],
	[
		12,
		13,
		11,
		15,
		6,
		9,
		9,
		7,
		12,
		15,
		11,
		13,
		7,
		8,
		7,
		7
	],
	[
		13,
		15,
		14,
		11,
		7,
		7,
		6,
		8,
		13,
		14,
		13,
		12,
		5,
		5,
		6,
		9
	],
	[
		14,
		11,
		12,
		14,
		8,
		6,
		5,
		5,
		15,
		12,
		15,
		14,
		9,
		9,
		8,
		6
	],
	[
		15,
		12,
		13,
		13,
		9,
		5,
		8,
		6,
		14,
		11,
		12,
		11,
		8,
		6,
		5,
		5
	]
].map((i) => new Uint8Array(i));
const shiftsL = /* @__PURE__ */ idxL.map((idx, i) => idx.map((j) => shifts[i][j]));
const shiftsR = /* @__PURE__ */ idxR.map((idx, i) => idx.map((j) => shifts[i][j]));
const Kl = /* @__PURE__ */ new Uint32Array([
	0,
	0x5a827999,
	0x6ed9eba1,
	0x8f1bbcdc,
	0xa953fd4e
]);
const Kr = /* @__PURE__ */ new Uint32Array([
	0x50a28be6,
	0x5c4dd124,
	0x6d703ef3,
	0x7a6d76e9,
	0
]);
const rotl$1 = (word, shift) => word << shift | word >>> 32 - shift;
function f(group, x, y, z) {
	if (group === 0) return x ^ y ^ z;
	else if (group === 1) return x & y | ~x & z;
	else if (group === 2) return (x | ~y) ^ z;
	else if (group === 3) return x & z | y & ~z;
	else return x ^ (y | ~z);
}
const BUF = /* @__PURE__ */ new Uint32Array(16);
var RIPEMD160 = class extends SHA2 {
	constructor() {
		super(64, 20, 8, true);
		this.h0 = 0x67452301;
		this.h1 = -271733879;
		this.h2 = -0x67452302;
		this.h3 = 271733878;
		this.h4 = -0x3c2d1e10;
	}
	get() {
		const { h0, h1, h2, h3, h4 } = this;
		return [
			h0,
			h1,
			h2,
			h3,
			h4
		];
	}
	set(h0, h1, h2, h3, h4) {
		this.h0 = h0 | 0;
		this.h1 = h1 | 0;
		this.h2 = h2 | 0;
		this.h3 = h3 | 0;
		this.h4 = h4 | 0;
	}
	process(view, offset) {
		for (let i = 0; i < 16; i++, offset += 4) BUF[i] = view.getUint32(offset, true);
		let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
		for (let group = 0; group < 5; group++) {
			const rGroup = 4 - group;
			const hbl = Kl[group], hbr = Kr[group];
			const rl = idxL[group], rr = idxR[group];
			const sl = shiftsL[group], sr = shiftsR[group];
			for (let i = 0; i < 16; i++) {
				const tl = rotl$1(al + f(group, bl, cl, dl) + BUF[rl[i]] + hbl, sl[i]) + el | 0;
				al = el, el = dl, dl = rotl$1(cl, 10) | 0, cl = bl, bl = tl;
			}
			for (let i = 0; i < 16; i++) {
				const tr = rotl$1(ar + f(rGroup, br, cr, dr) + BUF[rr[i]] + hbr, sr[i]) + er | 0;
				ar = er, er = dr, dr = rotl$1(cr, 10) | 0, cr = br, br = tr;
			}
		}
		this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
	}
	roundClean() {
		BUF.fill(0);
	}
	destroy() {
		this.destroyed = true;
		this.buffer.fill(0);
		this.set(0, 0, 0, 0, 0);
	}
};
/**
* RIPEMD-160 - a hash function from 1990s.
* @param message - msg that would be hashed
*/
const ripemd160$1 = /* @__PURE__ */ wrapConstructor(() => new RIPEMD160());
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/ripemd160.js
let locked$2 = false;
const _ripemd160 = function(data) {
	return ripemd160$1(data);
};
let __ripemd160 = _ripemd160;
/**
*  Compute the cryptographic RIPEMD-160 hash of %%data%%.
*
*  @_docloc: api/crypto:Hash Functions
*  @returns DataHexstring
*
*  @example:
*    ripemd160("0x")
*    //_result:
*
*    ripemd160("0x1337")
*    //_result:
*
*    ripemd160(new Uint8Array([ 0x13, 0x37 ]))
*    //_result:
*
*/
function ripemd160(_data) {
	const data = getBytes(_data, "data");
	return hexlify(__ripemd160(data));
}
ripemd160._ = _ripemd160;
ripemd160.lock = function() {
	locked$2 = true;
};
ripemd160.register = function(func) {
	if (locked$2) throw new TypeError("ripemd160 is locked");
	__ripemd160 = func;
};
Object.freeze(ripemd160);
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/pbkdf2.js
/**
*  A **Password-Based Key-Derivation Function** is designed to create
*  a sequence of bytes suitible as a **key** from a human-rememberable
*  password.
*
*  @_subsection: api/crypto:Passwords  [about-pbkdf]
*/
let locked$1 = false;
const _pbkdf2 = function(password, salt, iterations, keylen, algo) {
	return pbkdf2Sync(password, salt, iterations, keylen, algo);
};
let __pbkdf2 = _pbkdf2;
/**
*  Return the [[link-pbkdf2]] for %%keylen%% bytes for %%password%% using
*  the %%salt%% and using %%iterations%% of %%algo%%.
*
*  This PBKDF is outdated and should not be used in new projects, but is
*  required to decrypt older files.
*
*  @example:
*    // The password must be converted to bytes, and it is generally
*    // best practices to ensure the string has been normalized. Many
*    // formats explicitly indicate the normalization form to use.
*    password = "hello"
*    passwordBytes = toUtf8Bytes(password, "NFKC")
*
*    salt = id("some-salt")
*
*    // Compute the PBKDF2
*    pbkdf2(passwordBytes, salt, 1024, 16, "sha256")
*    //_result:
*/
function pbkdf2(_password, _salt, iterations, keylen, algo) {
	const password = getBytes(_password, "password");
	const salt = getBytes(_salt, "salt");
	return hexlify(__pbkdf2(password, salt, iterations, keylen, algo));
}
pbkdf2._ = _pbkdf2;
pbkdf2.lock = function() {
	locked$1 = true;
};
pbkdf2.register = function(func) {
	if (locked$1) throw new Error("pbkdf2 is locked");
	__pbkdf2 = func;
};
Object.freeze(pbkdf2);
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/random.js
/**
*  A **Cryptographically Secure Random Value** is one that has been
*  generated with additional care take to prevent side-channels
*  from allowing others to detect it and prevent others from through
*  coincidence generate the same values.
*
*  @_subsection: api/crypto:Random Values  [about-crypto-random]
*/
let locked = false;
const _randomBytes = function(length) {
	return new Uint8Array(randomBytes$1(length));
};
let __randomBytes = _randomBytes;
/**
*  Return %%length%% bytes of cryptographically secure random data.
*
*  @example:
*    randomBytes(8)
*    //_result:
*/
function randomBytes(length) {
	return __randomBytes(length);
}
randomBytes._ = _randomBytes;
randomBytes.lock = function() {
	locked = true;
};
randomBytes.register = function(func) {
	if (locked) throw new Error("randomBytes is locked");
	__randomBytes = func;
};
Object.freeze(randomBytes);
// node_modules/.pnpm/@noble+hashes@1.3.2/node_modules/@noble/hashes/esm/scrypt.js
const rotl = (a, b) => a << b | a >>> 32 - b;
function XorAndSalsa(prev, pi, input, ii, out, oi) {
	let y00 = prev[pi++] ^ input[ii++], y01 = prev[pi++] ^ input[ii++];
	let y02 = prev[pi++] ^ input[ii++], y03 = prev[pi++] ^ input[ii++];
	let y04 = prev[pi++] ^ input[ii++], y05 = prev[pi++] ^ input[ii++];
	let y06 = prev[pi++] ^ input[ii++], y07 = prev[pi++] ^ input[ii++];
	let y08 = prev[pi++] ^ input[ii++], y09 = prev[pi++] ^ input[ii++];
	let y10 = prev[pi++] ^ input[ii++], y11 = prev[pi++] ^ input[ii++];
	let y12 = prev[pi++] ^ input[ii++], y13 = prev[pi++] ^ input[ii++];
	let y14 = prev[pi++] ^ input[ii++], y15 = prev[pi++] ^ input[ii++];
	let x00 = y00, x01 = y01, x02 = y02, x03 = y03, x04 = y04, x05 = y05, x06 = y06, x07 = y07, x08 = y08, x09 = y09, x10 = y10, x11 = y11, x12 = y12, x13 = y13, x14 = y14, x15 = y15;
	for (let i = 0; i < 8; i += 2) {
		x04 ^= rotl(x00 + x12 | 0, 7);
		x08 ^= rotl(x04 + x00 | 0, 9);
		x12 ^= rotl(x08 + x04 | 0, 13);
		x00 ^= rotl(x12 + x08 | 0, 18);
		x09 ^= rotl(x05 + x01 | 0, 7);
		x13 ^= rotl(x09 + x05 | 0, 9);
		x01 ^= rotl(x13 + x09 | 0, 13);
		x05 ^= rotl(x01 + x13 | 0, 18);
		x14 ^= rotl(x10 + x06 | 0, 7);
		x02 ^= rotl(x14 + x10 | 0, 9);
		x06 ^= rotl(x02 + x14 | 0, 13);
		x10 ^= rotl(x06 + x02 | 0, 18);
		x03 ^= rotl(x15 + x11 | 0, 7);
		x07 ^= rotl(x03 + x15 | 0, 9);
		x11 ^= rotl(x07 + x03 | 0, 13);
		x15 ^= rotl(x11 + x07 | 0, 18);
		x01 ^= rotl(x00 + x03 | 0, 7);
		x02 ^= rotl(x01 + x00 | 0, 9);
		x03 ^= rotl(x02 + x01 | 0, 13);
		x00 ^= rotl(x03 + x02 | 0, 18);
		x06 ^= rotl(x05 + x04 | 0, 7);
		x07 ^= rotl(x06 + x05 | 0, 9);
		x04 ^= rotl(x07 + x06 | 0, 13);
		x05 ^= rotl(x04 + x07 | 0, 18);
		x11 ^= rotl(x10 + x09 | 0, 7);
		x08 ^= rotl(x11 + x10 | 0, 9);
		x09 ^= rotl(x08 + x11 | 0, 13);
		x10 ^= rotl(x09 + x08 | 0, 18);
		x12 ^= rotl(x15 + x14 | 0, 7);
		x13 ^= rotl(x12 + x15 | 0, 9);
		x14 ^= rotl(x13 + x12 | 0, 13);
		x15 ^= rotl(x14 + x13 | 0, 18);
	}
	out[oi++] = y00 + x00 | 0;
	out[oi++] = y01 + x01 | 0;
	out[oi++] = y02 + x02 | 0;
	out[oi++] = y03 + x03 | 0;
	out[oi++] = y04 + x04 | 0;
	out[oi++] = y05 + x05 | 0;
	out[oi++] = y06 + x06 | 0;
	out[oi++] = y07 + x07 | 0;
	out[oi++] = y08 + x08 | 0;
	out[oi++] = y09 + x09 | 0;
	out[oi++] = y10 + x10 | 0;
	out[oi++] = y11 + x11 | 0;
	out[oi++] = y12 + x12 | 0;
	out[oi++] = y13 + x13 | 0;
	out[oi++] = y14 + x14 | 0;
	out[oi++] = y15 + x15 | 0;
}
function BlockMix(input, ii, out, oi, r) {
	let head = oi + 0;
	let tail = oi + 16 * r;
	for (let i = 0; i < 16; i++) out[tail + i] = input[ii + (2 * r - 1) * 16 + i];
	for (let i = 0; i < r; i++, head += 16, ii += 16) {
		XorAndSalsa(out, tail, input, ii, out, head);
		if (i > 0) tail += 16;
		XorAndSalsa(out, head, input, ii += 16, out, tail);
	}
}
function scryptInit(password, salt, _opts) {
	const { N, r, p, dkLen, asyncTick, maxmem, onProgress } = checkOpts({
		dkLen: 32,
		asyncTick: 10,
		maxmem: 1024 ** 3 + 1024
	}, _opts);
	number(N);
	number(r);
	number(p);
	number(dkLen);
	number(asyncTick);
	number(maxmem);
	if (onProgress !== void 0 && typeof onProgress !== "function") throw new Error("progressCb should be function");
	const blockSize = 128 * r;
	const blockSize32 = blockSize / 4;
	if (N <= 1 || (N & N - 1) !== 0 || N >= 2 ** (blockSize / 8) || N > 2 ** 32) throw new Error("Scrypt: N must be larger than 1, a power of 2, less than 2^(128 * r / 8) and less than 2^32");
	if (p < 0 || p > (2 ** 32 - 1) * 32 / blockSize) throw new Error("Scrypt: p must be a positive integer less than or equal to ((2^32 - 1) * 32) / (128 * r)");
	if (dkLen < 0 || dkLen > (2 ** 32 - 1) * 32) throw new Error("Scrypt: dkLen should be positive integer less than or equal to (2^32 - 1) * 32");
	const memUsed = blockSize * (N + p);
	if (memUsed > maxmem) throw new Error(`Scrypt: parameters too large, ${memUsed} (128 * r * (N + p)) > ${maxmem} (maxmem)`);
	const B = pbkdf2$1(sha256$1, password, salt, {
		c: 1,
		dkLen: blockSize * p
	});
	const B32 = u32(B);
	const V = u32(new Uint8Array(blockSize * N));
	const tmp = u32(new Uint8Array(blockSize));
	let blockMixCb = () => {};
	if (onProgress) {
		const totalBlockMix = 2 * N * p;
		const callbackPer = Math.max(Math.floor(totalBlockMix / 1e4), 1);
		let blockMixCnt = 0;
		blockMixCb = () => {
			blockMixCnt++;
			if (onProgress && (!(blockMixCnt % callbackPer) || blockMixCnt === totalBlockMix)) onProgress(blockMixCnt / totalBlockMix);
		};
	}
	return {
		N,
		r,
		p,
		dkLen,
		blockSize32,
		V,
		B32,
		B,
		tmp,
		blockMixCb,
		asyncTick
	};
}
function scryptOutput(password, dkLen, B, V, tmp) {
	const res = pbkdf2$1(sha256$1, password, B, {
		c: 1,
		dkLen
	});
	B.fill(0);
	V.fill(0);
	tmp.fill(0);
	return res;
}
/**
* Scrypt KDF from RFC 7914.
* @param password - pass
* @param salt - salt
* @param opts - parameters
* - `N` is cpu/mem work factor (power of 2 e.g. 2**18)
* - `r` is block size (8 is common), fine-tunes sequential memory read size and performance
* - `p` is parallelization factor (1 is common)
* - `dkLen` is output key length in bytes e.g. 32.
* - `asyncTick` - (default: 10) max time in ms for which async function can block execution
* - `maxmem` - (default: `1024 ** 3 + 1024` aka 1GB+1KB). A limit that the app could use for scrypt
* - `onProgress` - callback function that would be executed for progress report
* @returns Derived key
*/
function scrypt$1(password, salt, opts) {
	const { N, r, p, dkLen, blockSize32, V, B32, B, tmp, blockMixCb } = scryptInit(password, salt, opts);
	for (let pi = 0; pi < p; pi++) {
		const Pi = blockSize32 * pi;
		for (let i = 0; i < blockSize32; i++) V[i] = B32[Pi + i];
		for (let i = 0, pos = 0; i < N - 1; i++) {
			BlockMix(V, pos, V, pos += blockSize32, r);
			blockMixCb();
		}
		BlockMix(V, (N - 1) * blockSize32, B32, Pi, r);
		blockMixCb();
		for (let i = 0; i < N; i++) {
			const j = B32[Pi + blockSize32 - 16] % N;
			for (let k = 0; k < blockSize32; k++) tmp[k] = B32[Pi + k] ^ V[j * blockSize32 + k];
			BlockMix(tmp, 0, B32, Pi, r);
			blockMixCb();
		}
	}
	return scryptOutput(password, dkLen, B, V, tmp);
}
/**
* Scrypt KDF from RFC 7914.
*/
async function scryptAsync(password, salt, opts) {
	const { N, r, p, dkLen, blockSize32, V, B32, B, tmp, blockMixCb, asyncTick } = scryptInit(password, salt, opts);
	for (let pi = 0; pi < p; pi++) {
		const Pi = blockSize32 * pi;
		for (let i = 0; i < blockSize32; i++) V[i] = B32[Pi + i];
		let pos = 0;
		await asyncLoop(N - 1, asyncTick, () => {
			BlockMix(V, pos, V, pos += blockSize32, r);
			blockMixCb();
		});
		BlockMix(V, (N - 1) * blockSize32, B32, Pi, r);
		blockMixCb();
		await asyncLoop(N, asyncTick, () => {
			const j = B32[Pi + blockSize32 - 16] % N;
			for (let k = 0; k < blockSize32; k++) tmp[k] = B32[Pi + k] ^ V[j * blockSize32 + k];
			BlockMix(tmp, 0, B32, Pi, r);
			blockMixCb();
		});
	}
	return scryptOutput(password, dkLen, B, V, tmp);
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/scrypt.js
let lockedSync = false;
let lockedAsync = false;
const _scryptAsync = async function(passwd, salt, N, r, p, dkLen, onProgress) {
	return await scryptAsync(passwd, salt, {
		N,
		r,
		p,
		dkLen,
		onProgress
	});
};
const _scryptSync = function(passwd, salt, N, r, p, dkLen) {
	return scrypt$1(passwd, salt, {
		N,
		r,
		p,
		dkLen
	});
};
let __scryptAsync = _scryptAsync;
let __scryptSync = _scryptSync;
/**
*  The [[link-wiki-scrypt]] uses a memory and cpu hard method of
*  derivation to increase the resource cost to brute-force a password
*  for a given key.
*
*  This means this algorithm is intentionally slow, and can be tuned to
*  become slower. As computation and memory speed improve over time,
*  increasing the difficulty maintains the cost of an attacker.
*
*  For example, if a target time of 5 seconds is used, a legitimate user
*  which knows their password requires only 5 seconds to unlock their
*  account. A 6 character password has 68 billion possibilities, which
*  would require an attacker to invest over 10,000 years of CPU time. This
*  is of course a crude example (as password generally aren't random),
*  but demonstrates to value of imposing large costs to decryption.
*
*  For this reason, if building a UI which involved decrypting or
*  encrypting datsa using scrypt, it is recommended to use a
*  [[ProgressCallback]] (as event short periods can seem lik an eternity
*  if the UI freezes). Including the phrase //"decrypting"// in the UI
*  can also help, assuring the user their waiting is for a good reason.
*
*  @_docloc: api/crypto:Passwords
*
*  @example:
*    // The password must be converted to bytes, and it is generally
*    // best practices to ensure the string has been normalized. Many
*    // formats explicitly indicate the normalization form to use.
*    password = "hello"
*    passwordBytes = toUtf8Bytes(password, "NFKC")
*
*    salt = id("some-salt")
*
*    // Compute the scrypt
*    scrypt(passwordBytes, salt, 1024, 8, 1, 16)
*    //_result:
*/
async function scrypt(_passwd, _salt, N, r, p, dkLen, progress) {
	const passwd = getBytes(_passwd, "passwd");
	const salt = getBytes(_salt, "salt");
	return hexlify(await __scryptAsync(passwd, salt, N, r, p, dkLen, progress));
}
scrypt._ = _scryptAsync;
scrypt.lock = function() {
	lockedAsync = true;
};
scrypt.register = function(func) {
	if (lockedAsync) throw new Error("scrypt is locked");
	__scryptAsync = func;
};
Object.freeze(scrypt);
/**
*  Provides a synchronous variant of [[scrypt]].
*
*  This will completely lock up and freeze the UI in a browser and will
*  prevent any event loop from progressing. For this reason, it is
*  preferred to use the [async variant](scrypt).
*
*  @_docloc: api/crypto:Passwords
*
*  @example:
*    // The password must be converted to bytes, and it is generally
*    // best practices to ensure the string has been normalized. Many
*    // formats explicitly indicate the normalization form to use.
*    password = "hello"
*    passwordBytes = toUtf8Bytes(password, "NFKC")
*
*    salt = id("some-salt")
*
*    // Compute the scrypt
*    scryptSync(passwordBytes, salt, 1024, 8, 1, 16)
*    //_result:
*/
function scryptSync(_passwd, _salt, N, r, p, dkLen) {
	const passwd = getBytes(_passwd, "passwd");
	const salt = getBytes(_salt, "salt");
	return hexlify(__scryptSync(passwd, salt, N, r, p, dkLen));
}
scryptSync._ = _scryptSync;
scryptSync.lock = function() {
	lockedSync = true;
};
scryptSync.register = function(func) {
	if (lockedSync) throw new Error("scryptSync is locked");
	__scryptSync = func;
};
Object.freeze(scryptSync);
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/sha2.js
const _sha256 = function(data) {
	return createHash("sha256").update(data).digest();
};
const _sha512 = function(data) {
	return createHash("sha512").update(data).digest();
};
let __sha256 = _sha256;
let __sha512 = _sha512;
let locked256 = false;
let locked512 = false;
/**
*  Compute the cryptographic SHA2-256 hash of %%data%%.
*
*  @_docloc: api/crypto:Hash Functions
*  @returns DataHexstring
*
*  @example:
*    sha256("0x")
*    //_result:
*
*    sha256("0x1337")
*    //_result:
*
*    sha256(new Uint8Array([ 0x13, 0x37 ]))
*    //_result:
*
*/
function sha256(_data) {
	const data = getBytes(_data, "data");
	return hexlify(__sha256(data));
}
sha256._ = _sha256;
sha256.lock = function() {
	locked256 = true;
};
sha256.register = function(func) {
	if (locked256) throw new Error("sha256 is locked");
	__sha256 = func;
};
Object.freeze(sha256);
/**
*  Compute the cryptographic SHA2-512 hash of %%data%%.
*
*  @_docloc: api/crypto:Hash Functions
*  @returns DataHexstring
*
*  @example:
*    sha512("0x")
*    //_result:
*
*    sha512("0x1337")
*    //_result:
*
*    sha512(new Uint8Array([ 0x13, 0x37 ]))
*    //_result:
*/
function sha512(_data) {
	const data = getBytes(_data, "data");
	return hexlify(__sha512(data));
}
sha512._ = _sha512;
sha512.lock = function() {
	locked512 = true;
};
sha512.register = function(func) {
	if (locked512) throw new Error("sha512 is locked");
	__sha512 = func;
};
Object.freeze(sha256);
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/abstract/utils.js
var utils_exports = /* @__PURE__ */ __exportAll({
	bitGet: () => bitGet,
	bitLen: () => bitLen,
	bitMask: () => bitMask,
	bitSet: () => bitSet,
	bytesToHex: () => bytesToHex,
	bytesToNumberBE: () => bytesToNumberBE,
	bytesToNumberLE: () => bytesToNumberLE,
	concatBytes: () => concatBytes,
	createHmacDrbg: () => createHmacDrbg,
	ensureBytes: () => ensureBytes,
	equalBytes: () => equalBytes,
	hexToBytes: () => hexToBytes,
	hexToNumber: () => hexToNumber,
	numberToBytesBE: () => numberToBytesBE,
	numberToBytesLE: () => numberToBytesLE,
	numberToHexUnpadded: () => numberToHexUnpadded,
	numberToVarBytesBE: () => numberToVarBytesBE,
	utf8ToBytes: () => utf8ToBytes,
	validateObject: () => validateObject
});
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$3 = BigInt(0);
const _1n$4 = BigInt(1);
const _2n$2 = BigInt(2);
const u8a = (a) => a instanceof Uint8Array;
const hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
/**
* @example bytesToHex(Uint8Array.from([0xca, 0xfe, 0x01, 0x23])) // 'cafe0123'
*/
function bytesToHex(bytes) {
	if (!u8a(bytes)) throw new Error("Uint8Array expected");
	let hex = "";
	for (let i = 0; i < bytes.length; i++) hex += hexes[bytes[i]];
	return hex;
}
function numberToHexUnpadded(num) {
	const hex = num.toString(16);
	return hex.length & 1 ? `0${hex}` : hex;
}
function hexToNumber(hex) {
	if (typeof hex !== "string") throw new Error("hex string expected, got " + typeof hex);
	return BigInt(hex === "" ? "0" : `0x${hex}`);
}
/**
* @example hexToBytes('cafe0123') // Uint8Array.from([0xca, 0xfe, 0x01, 0x23])
*/
function hexToBytes(hex) {
	if (typeof hex !== "string") throw new Error("hex string expected, got " + typeof hex);
	const len = hex.length;
	if (len % 2) throw new Error("padded hex string expected, got unpadded hex of length " + len);
	const array = new Uint8Array(len / 2);
	for (let i = 0; i < array.length; i++) {
		const j = i * 2;
		const hexByte = hex.slice(j, j + 2);
		const byte = Number.parseInt(hexByte, 16);
		if (Number.isNaN(byte) || byte < 0) throw new Error("Invalid byte sequence");
		array[i] = byte;
	}
	return array;
}
function bytesToNumberBE(bytes) {
	return hexToNumber(bytesToHex(bytes));
}
function bytesToNumberLE(bytes) {
	if (!u8a(bytes)) throw new Error("Uint8Array expected");
	return hexToNumber(bytesToHex(Uint8Array.from(bytes).reverse()));
}
function numberToBytesBE(n, len) {
	return hexToBytes(n.toString(16).padStart(len * 2, "0"));
}
function numberToBytesLE(n, len) {
	return numberToBytesBE(n, len).reverse();
}
function numberToVarBytesBE(n) {
	return hexToBytes(numberToHexUnpadded(n));
}
/**
* Takes hex string or Uint8Array, converts to Uint8Array.
* Validates output length.
* Will throw error for other types.
* @param title descriptive title for an error e.g. 'private key'
* @param hex hex string or Uint8Array
* @param expectedLength optional, will compare to result array's length
* @returns
*/
function ensureBytes(title, hex, expectedLength) {
	let res;
	if (typeof hex === "string") try {
		res = hexToBytes(hex);
	} catch (e) {
		throw new Error(`${title} must be valid hex string, got "${hex}". Cause: ${e}`);
	}
	else if (u8a(hex)) res = Uint8Array.from(hex);
	else throw new Error(`${title} must be hex string or Uint8Array`);
	const len = res.length;
	if (typeof expectedLength === "number" && len !== expectedLength) throw new Error(`${title} expected ${expectedLength} bytes, got ${len}`);
	return res;
}
/**
* Copies several Uint8Arrays into one.
*/
function concatBytes(...arrays) {
	const r = new Uint8Array(arrays.reduce((sum, a) => sum + a.length, 0));
	let pad = 0;
	arrays.forEach((a) => {
		if (!u8a(a)) throw new Error("Uint8Array expected");
		r.set(a, pad);
		pad += a.length;
	});
	return r;
}
function equalBytes(b1, b2) {
	if (b1.length !== b2.length) return false;
	for (let i = 0; i < b1.length; i++) if (b1[i] !== b2[i]) return false;
	return true;
}
/**
* @example utf8ToBytes('abc') // new Uint8Array([97, 98, 99])
*/
function utf8ToBytes(str) {
	if (typeof str !== "string") throw new Error(`utf8ToBytes expected string, got ${typeof str}`);
	return new Uint8Array(new TextEncoder().encode(str));
}
/**
* Calculates amount of bits in a bigint.
* Same as `n.toString(2).length`
*/
function bitLen(n) {
	let len = 0;
	for (; n > _0n$3; n >>= _1n$4, len += 1);
	return len;
}
/**
* Gets single bit at position.
* NOTE: first bit position is 0 (same as arrays)
* Same as `!!+Array.from(n.toString(2)).reverse()[pos]`
*/
function bitGet(n, pos) {
	return n >> BigInt(pos) & _1n$4;
}
/**
* Sets single bit at position.
*/
const bitSet = (n, pos, value) => {
	return n | (value ? _1n$4 : _0n$3) << BigInt(pos);
};
/**
* Calculate mask for N bits. Not using ** operator with bigints because of old engines.
* Same as BigInt(`0b${Array(i).fill('1').join('')}`)
*/
const bitMask = (n) => (_2n$2 << BigInt(n - 1)) - _1n$4;
const u8n = (data) => new Uint8Array(data);
const u8fr = (arr) => Uint8Array.from(arr);
/**
* Minimal HMAC-DRBG from NIST 800-90 for RFC6979 sigs.
* @returns function that will call DRBG until 2nd arg returns something meaningful
* @example
*   const drbg = createHmacDRBG<Key>(32, 32, hmac);
*   drbg(seed, bytesToKey); // bytesToKey must return Key or undefined
*/
function createHmacDrbg(hashLen, qByteLen, hmacFn) {
	if (typeof hashLen !== "number" || hashLen < 2) throw new Error("hashLen must be a number");
	if (typeof qByteLen !== "number" || qByteLen < 2) throw new Error("qByteLen must be a number");
	if (typeof hmacFn !== "function") throw new Error("hmacFn must be a function");
	let v = u8n(hashLen);
	let k = u8n(hashLen);
	let i = 0;
	const reset = () => {
		v.fill(1);
		k.fill(0);
		i = 0;
	};
	const h = (...b) => hmacFn(k, v, ...b);
	const reseed = (seed = u8n()) => {
		k = h(u8fr([0]), seed);
		v = h();
		if (seed.length === 0) return;
		k = h(u8fr([1]), seed);
		v = h();
	};
	const gen = () => {
		if (i++ >= 1e3) throw new Error("drbg: tried 1000 values");
		let len = 0;
		const out = [];
		while (len < qByteLen) {
			v = h();
			const sl = v.slice();
			out.push(sl);
			len += v.length;
		}
		return concatBytes(...out);
	};
	const genUntil = (seed, pred) => {
		reset();
		reseed(seed);
		let res = void 0;
		while (!(res = pred(gen()))) reseed();
		reset();
		return res;
	};
	return genUntil;
}
const validatorFns = {
	bigint: (val) => typeof val === "bigint",
	function: (val) => typeof val === "function",
	boolean: (val) => typeof val === "boolean",
	string: (val) => typeof val === "string",
	stringOrUint8Array: (val) => typeof val === "string" || val instanceof Uint8Array,
	isSafeInteger: (val) => Number.isSafeInteger(val),
	array: (val) => Array.isArray(val),
	field: (val, object) => object.Fp.isValid(val),
	hash: (val) => typeof val === "function" && Number.isSafeInteger(val.outputLen)
};
function validateObject(object, validators, optValidators = {}) {
	const checkField = (fieldName, type, isOptional) => {
		const checkVal = validatorFns[type];
		if (typeof checkVal !== "function") throw new Error(`Invalid validator "${type}", expected function`);
		const val = object[fieldName];
		if (isOptional && val === void 0) return;
		if (!checkVal(val, object)) throw new Error(`Invalid param ${String(fieldName)}=${val} (${typeof val}), expected ${type}`);
	};
	for (const [fieldName, type] of Object.entries(validators)) checkField(fieldName, type, false);
	for (const [fieldName, type] of Object.entries(optValidators)) checkField(fieldName, type, true);
	return object;
}
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/abstract/modular.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$2 = BigInt(0);
const _1n$3 = BigInt(1);
const _2n$1 = BigInt(2);
const _3n$1 = BigInt(3);
const _4n = BigInt(4);
const _5n = BigInt(5);
const _8n = BigInt(8);
const _16n = BigInt(16);
function mod(a, b) {
	const result = a % b;
	return result >= _0n$2 ? result : b + result;
}
/**
* Efficiently raise num to power and do modular division.
* Unsafe in some contexts: uses ladder, so can expose bigint bits.
* @example
* pow(2n, 6n, 11n) // 64n % 11n == 9n
*/
function pow(num, power, modulo) {
	if (modulo <= _0n$2 || power < _0n$2) throw new Error("Expected power/modulo > 0");
	if (modulo === _1n$3) return _0n$2;
	let res = _1n$3;
	while (power > _0n$2) {
		if (power & _1n$3) res = res * num % modulo;
		num = num * num % modulo;
		power >>= _1n$3;
	}
	return res;
}
function pow2(x, power, modulo) {
	let res = x;
	while (power-- > _0n$2) {
		res *= res;
		res %= modulo;
	}
	return res;
}
function invert(number, modulo) {
	if (number === _0n$2 || modulo <= _0n$2) throw new Error(`invert: expected positive integers, got n=${number} mod=${modulo}`);
	let a = mod(number, modulo);
	let b = modulo;
	let x = _0n$2, y = _1n$3, u = _1n$3, v = _0n$2;
	while (a !== _0n$2) {
		const q = b / a;
		const r = b % a;
		const m = x - u * q;
		const n = y - v * q;
		b = a, a = r, x = u, y = v, u = m, v = n;
	}
	if (b !== _1n$3) throw new Error("invert: does not exist");
	return mod(x, modulo);
}
/**
* Tonelli-Shanks square root search algorithm.
* 1. https://eprint.iacr.org/2012/685.pdf (page 12)
* 2. Square Roots from 1; 24, 51, 10 to Dan Shanks
* Will start an infinite loop if field order P is not prime.
* @param P field order
* @returns function that takes field Fp (created from P) and number n
*/
function tonelliShanks(P) {
	const legendreC = (P - _1n$3) / _2n$1;
	let Q, S, Z;
	for (Q = P - _1n$3, S = 0; Q % _2n$1 === _0n$2; Q /= _2n$1, S++);
	for (Z = _2n$1; Z < P && pow(Z, legendreC, P) !== P - _1n$3; Z++);
	if (S === 1) {
		const p1div4 = (P + _1n$3) / _4n;
		return function tonelliFast(Fp, n) {
			const root = Fp.pow(n, p1div4);
			if (!Fp.eql(Fp.sqr(root), n)) throw new Error("Cannot find square root");
			return root;
		};
	}
	const Q1div2 = (Q + _1n$3) / _2n$1;
	return function tonelliSlow(Fp, n) {
		if (Fp.pow(n, legendreC) === Fp.neg(Fp.ONE)) throw new Error("Cannot find square root");
		let r = S;
		let g = Fp.pow(Fp.mul(Fp.ONE, Z), Q);
		let x = Fp.pow(n, Q1div2);
		let b = Fp.pow(n, Q);
		while (!Fp.eql(b, Fp.ONE)) {
			if (Fp.eql(b, Fp.ZERO)) return Fp.ZERO;
			let m = 1;
			for (let t2 = Fp.sqr(b); m < r; m++) {
				if (Fp.eql(t2, Fp.ONE)) break;
				t2 = Fp.sqr(t2);
			}
			const ge = Fp.pow(g, _1n$3 << BigInt(r - m - 1));
			g = Fp.sqr(ge);
			x = Fp.mul(x, ge);
			b = Fp.mul(b, g);
			r = m;
		}
		return x;
	};
}
function FpSqrt(P) {
	if (P % _4n === _3n$1) {
		const p1div4 = (P + _1n$3) / _4n;
		return function sqrt3mod4(Fp, n) {
			const root = Fp.pow(n, p1div4);
			if (!Fp.eql(Fp.sqr(root), n)) throw new Error("Cannot find square root");
			return root;
		};
	}
	if (P % _8n === _5n) {
		const c1 = (P - _5n) / _8n;
		return function sqrt5mod8(Fp, n) {
			const n2 = Fp.mul(n, _2n$1);
			const v = Fp.pow(n2, c1);
			const nv = Fp.mul(n, v);
			const i = Fp.mul(Fp.mul(nv, _2n$1), v);
			const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
			if (!Fp.eql(Fp.sqr(root), n)) throw new Error("Cannot find square root");
			return root;
		};
	}
	P % _16n;
	return tonelliShanks(P);
}
const FIELD_FIELDS = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function validateField(field) {
	return validateObject(field, FIELD_FIELDS.reduce((map, val) => {
		map[val] = "function";
		return map;
	}, {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "isSafeInteger",
		BITS: "isSafeInteger"
	}));
}
/**
* Same as `pow` but for Fp: non-constant-time.
* Unsafe in some contexts: uses ladder, so can expose bigint bits.
*/
function FpPow(f, num, power) {
	if (power < _0n$2) throw new Error("Expected power > 0");
	if (power === _0n$2) return f.ONE;
	if (power === _1n$3) return num;
	let p = f.ONE;
	let d = num;
	while (power > _0n$2) {
		if (power & _1n$3) p = f.mul(p, d);
		d = f.sqr(d);
		power >>= _1n$3;
	}
	return p;
}
/**
* Efficiently invert an array of Field elements.
* `inv(0)` will return `undefined` here: make sure to throw an error.
*/
function FpInvertBatch(f, nums) {
	const tmp = new Array(nums.length);
	const lastMultiplied = nums.reduce((acc, num, i) => {
		if (f.is0(num)) return acc;
		tmp[i] = acc;
		return f.mul(acc, num);
	}, f.ONE);
	const inverted = f.inv(lastMultiplied);
	nums.reduceRight((acc, num, i) => {
		if (f.is0(num)) return acc;
		tmp[i] = f.mul(acc, tmp[i]);
		return f.mul(acc, num);
	}, inverted);
	return tmp;
}
function nLength(n, nBitLength) {
	const _nBitLength = nBitLength !== void 0 ? nBitLength : n.toString(2).length;
	return {
		nBitLength: _nBitLength,
		nByteLength: Math.ceil(_nBitLength / 8)
	};
}
/**
* Initializes a finite field over prime. **Non-primes are not supported.**
* Do not init in loop: slow. Very fragile: always run a benchmark on a change.
* Major performance optimizations:
* * a) denormalized operations like mulN instead of mul
* * b) same object shape: never add or remove keys
* * c) Object.freeze
* @param ORDER prime positive bigint
* @param bitLen how many bits the field consumes
* @param isLE (def: false) if encoding / decoding should be in little-endian
* @param redef optional faster redefinitions of sqrt and other methods
*/
function Field(ORDER, bitLen, isLE = false, redef = {}) {
	if (ORDER <= _0n$2) throw new Error(`Expected Field ORDER > 0, got ${ORDER}`);
	const { nBitLength: BITS, nByteLength: BYTES } = nLength(ORDER, bitLen);
	if (BYTES > 2048) throw new Error("Field lengths over 2048 bytes are not supported");
	const sqrtP = FpSqrt(ORDER);
	const f = Object.freeze({
		ORDER,
		BITS,
		BYTES,
		MASK: bitMask(BITS),
		ZERO: _0n$2,
		ONE: _1n$3,
		create: (num) => mod(num, ORDER),
		isValid: (num) => {
			if (typeof num !== "bigint") throw new Error(`Invalid field element: expected bigint, got ${typeof num}`);
			return _0n$2 <= num && num < ORDER;
		},
		is0: (num) => num === _0n$2,
		isOdd: (num) => (num & _1n$3) === _1n$3,
		neg: (num) => mod(-num, ORDER),
		eql: (lhs, rhs) => lhs === rhs,
		sqr: (num) => mod(num * num, ORDER),
		add: (lhs, rhs) => mod(lhs + rhs, ORDER),
		sub: (lhs, rhs) => mod(lhs - rhs, ORDER),
		mul: (lhs, rhs) => mod(lhs * rhs, ORDER),
		pow: (num, power) => FpPow(f, num, power),
		div: (lhs, rhs) => mod(lhs * invert(rhs, ORDER), ORDER),
		sqrN: (num) => num * num,
		addN: (lhs, rhs) => lhs + rhs,
		subN: (lhs, rhs) => lhs - rhs,
		mulN: (lhs, rhs) => lhs * rhs,
		inv: (num) => invert(num, ORDER),
		sqrt: redef.sqrt || ((n) => sqrtP(f, n)),
		invertBatch: (lst) => FpInvertBatch(f, lst),
		cmov: (a, b, c) => c ? b : a,
		toBytes: (num) => isLE ? numberToBytesLE(num, BYTES) : numberToBytesBE(num, BYTES),
		fromBytes: (bytes) => {
			if (bytes.length !== BYTES) throw new Error(`Fp.fromBytes: expected ${BYTES}, got ${bytes.length}`);
			return isLE ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
		}
	});
	return Object.freeze(f);
}
/**
* Returns total number of bytes consumed by the field element.
* For example, 32 bytes for usual 256-bit weierstrass curve.
* @param fieldOrder number of field elements, usually CURVE.n
* @returns byte length of field
*/
function getFieldBytesLength(fieldOrder) {
	if (typeof fieldOrder !== "bigint") throw new Error("field order must be bigint");
	const bitLength = fieldOrder.toString(2).length;
	return Math.ceil(bitLength / 8);
}
/**
* Returns minimal amount of bytes that can be safely reduced
* by field order.
* Should be 2^-128 for 128-bit curve such as P256.
* @param fieldOrder number of field elements, usually CURVE.n
* @returns byte length of target hash
*/
function getMinHashLength(fieldOrder) {
	const length = getFieldBytesLength(fieldOrder);
	return length + Math.ceil(length / 2);
}
/**
* "Constant-time" private key generation utility.
* Can take (n + n/2) or more bytes of uniform input e.g. from CSPRNG or KDF
* and convert them into private scalar, with the modulo bias being negligible.
* Needs at least 48 bytes of input for 32-byte private key.
* https://research.kudelskisecurity.com/2020/07/28/the-definitive-guide-to-modulo-bias-and-how-to-avoid-it/
* FIPS 186-5, A.2 https://csrc.nist.gov/publications/detail/fips/186/5/final
* RFC 9380, https://www.rfc-editor.org/rfc/rfc9380#section-5
* @param hash hash output from SHA3 or a similar function
* @param groupOrder size of subgroup - (e.g. secp256k1.CURVE.n)
* @param isLE interpret hash bytes as LE num
* @returns valid private scalar
*/
function mapHashToField(key, fieldOrder, isLE = false) {
	const len = key.length;
	const fieldLen = getFieldBytesLength(fieldOrder);
	const minLen = getMinHashLength(fieldOrder);
	if (len < 16 || len < minLen || len > 1024) throw new Error(`expected ${minLen}-1024 bytes of input, got ${len}`);
	const reduced = mod(isLE ? bytesToNumberBE(key) : bytesToNumberLE(key), fieldOrder - _1n$3) + _1n$3;
	return isLE ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
}
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/abstract/curve.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const _0n$1 = BigInt(0);
const _1n$2 = BigInt(1);
function wNAF(c, bits) {
	const constTimeNegate = (condition, item) => {
		const neg = item.negate();
		return condition ? neg : item;
	};
	const opts = (W) => {
		return {
			windows: Math.ceil(bits / W) + 1,
			windowSize: 2 ** (W - 1)
		};
	};
	return {
		constTimeNegate,
		unsafeLadder(elm, n) {
			let p = c.ZERO;
			let d = elm;
			while (n > _0n$1) {
				if (n & _1n$2) p = p.add(d);
				d = d.double();
				n >>= _1n$2;
			}
			return p;
		},
		/**
		* Creates a wNAF precomputation window. Used for caching.
		* Default window size is set by `utils.precompute()` and is equal to 8.
		* Number of precomputed points depends on the curve size:
		* 2^(𝑊−1) * (Math.ceil(𝑛 / 𝑊) + 1), where:
		* - 𝑊 is the window size
		* - 𝑛 is the bitlength of the curve order.
		* For a 256-bit curve and window size 8, the number of precomputed points is 128 * 33 = 4224.
		* @returns precomputed point tables flattened to a single array
		*/
		precomputeWindow(elm, W) {
			const { windows, windowSize } = opts(W);
			const points = [];
			let p = elm;
			let base = p;
			for (let window = 0; window < windows; window++) {
				base = p;
				points.push(base);
				for (let i = 1; i < windowSize; i++) {
					base = base.add(p);
					points.push(base);
				}
				p = base.double();
			}
			return points;
		},
		/**
		* Implements ec multiplication using precomputed tables and w-ary non-adjacent form.
		* @param W window size
		* @param precomputes precomputed tables
		* @param n scalar (we don't check here, but should be less than curve order)
		* @returns real and fake (for const-time) points
		*/
		wNAF(W, precomputes, n) {
			const { windows, windowSize } = opts(W);
			let p = c.ZERO;
			let f = c.BASE;
			const mask = BigInt(2 ** W - 1);
			const maxNumber = 2 ** W;
			const shiftBy = BigInt(W);
			for (let window = 0; window < windows; window++) {
				const offset = window * windowSize;
				let wbits = Number(n & mask);
				n >>= shiftBy;
				if (wbits > windowSize) {
					wbits -= maxNumber;
					n += _1n$2;
				}
				const offset1 = offset;
				const offset2 = offset + Math.abs(wbits) - 1;
				const cond1 = window % 2 !== 0;
				const cond2 = wbits < 0;
				if (wbits === 0) f = f.add(constTimeNegate(cond1, precomputes[offset1]));
				else p = p.add(constTimeNegate(cond2, precomputes[offset2]));
			}
			return {
				p,
				f
			};
		},
		wNAFCached(P, precomputesMap, n, transform) {
			const W = P._WINDOW_SIZE || 1;
			let comp = precomputesMap.get(P);
			if (!comp) {
				comp = this.precomputeWindow(P, W);
				if (W !== 1) precomputesMap.set(P, transform(comp));
			}
			return this.wNAF(W, comp, n);
		}
	};
}
function validateBasic(curve) {
	validateField(curve.Fp);
	validateObject(curve, {
		n: "bigint",
		h: "bigint",
		Gx: "field",
		Gy: "field"
	}, {
		nBitLength: "isSafeInteger",
		nByteLength: "isSafeInteger"
	});
	return Object.freeze({
		...nLength(curve.n, curve.nBitLength),
		...curve,
		p: curve.Fp.ORDER
	});
}
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/abstract/weierstrass.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function validatePointOpts(curve) {
	const opts = validateBasic(curve);
	validateObject(opts, {
		a: "field",
		b: "field"
	}, {
		allowedPrivateKeyLengths: "array",
		wrapPrivateKey: "boolean",
		isTorsionFree: "function",
		clearCofactor: "function",
		allowInfinityPoint: "boolean",
		fromBytes: "function",
		toBytes: "function"
	});
	const { endo, Fp, a } = opts;
	if (endo) {
		if (!Fp.eql(a, Fp.ZERO)) throw new Error("Endomorphism can only be defined for Koblitz curves that have a=0");
		if (typeof endo !== "object" || typeof endo.beta !== "bigint" || typeof endo.splitScalar !== "function") throw new Error("Expected endomorphism with beta: bigint and splitScalar: function");
	}
	return Object.freeze({ ...opts });
}
const { bytesToNumberBE: b2n, hexToBytes: h2b } = utils_exports;
const DER = {
	Err: class DERErr extends Error {
		constructor(m = "") {
			super(m);
		}
	},
	_parseInt(data) {
		const { Err: E } = DER;
		if (data.length < 2 || data[0] !== 2) throw new E("Invalid signature integer tag");
		const len = data[1];
		const res = data.subarray(2, len + 2);
		if (!len || res.length !== len) throw new E("Invalid signature integer: wrong length");
		if (res[0] & 128) throw new E("Invalid signature integer: negative");
		if (res[0] === 0 && !(res[1] & 128)) throw new E("Invalid signature integer: unnecessary leading zero");
		return {
			d: b2n(res),
			l: data.subarray(len + 2)
		};
	},
	toSig(hex) {
		const { Err: E } = DER;
		const data = typeof hex === "string" ? h2b(hex) : hex;
		if (!(data instanceof Uint8Array)) throw new Error("ui8a expected");
		let l = data.length;
		if (l < 2 || data[0] != 48) throw new E("Invalid signature tag");
		if (data[1] !== l - 2) throw new E("Invalid signature: incorrect length");
		const { d: r, l: sBytes } = DER._parseInt(data.subarray(2));
		const { d: s, l: rBytesLeft } = DER._parseInt(sBytes);
		if (rBytesLeft.length) throw new E("Invalid signature: left bytes after parsing");
		return {
			r,
			s
		};
	},
	hexFromSig(sig) {
		const slice = (s) => Number.parseInt(s[0], 16) & 8 ? "00" + s : s;
		const h = (num) => {
			const hex = num.toString(16);
			return hex.length & 1 ? `0${hex}` : hex;
		};
		const s = slice(h(sig.s));
		const r = slice(h(sig.r));
		const shl = s.length / 2;
		const rhl = r.length / 2;
		const sl = h(shl);
		const rl = h(rhl);
		return `30${h(rhl + shl + 4)}02${rl}${r}02${sl}${s}`;
	}
};
const _0n = BigInt(0);
const _1n$1 = BigInt(1);
const _3n = BigInt(3);
function weierstrassPoints(opts) {
	const CURVE = validatePointOpts(opts);
	const { Fp } = CURVE;
	const toBytes = CURVE.toBytes || ((_c, point, _isCompressed) => {
		const a = point.toAffine();
		return concatBytes(Uint8Array.from([4]), Fp.toBytes(a.x), Fp.toBytes(a.y));
	});
	const fromBytes = CURVE.fromBytes || ((bytes) => {
		const tail = bytes.subarray(1);
		return {
			x: Fp.fromBytes(tail.subarray(0, Fp.BYTES)),
			y: Fp.fromBytes(tail.subarray(Fp.BYTES, 2 * Fp.BYTES))
		};
	});
	/**
	* y² = x³ + ax + b: Short weierstrass curve formula
	* @returns y²
	*/
	function weierstrassEquation(x) {
		const { a, b } = CURVE;
		const x2 = Fp.sqr(x);
		const x3 = Fp.mul(x2, x);
		return Fp.add(Fp.add(x3, Fp.mul(x, a)), b);
	}
	if (!Fp.eql(Fp.sqr(CURVE.Gy), weierstrassEquation(CURVE.Gx))) throw new Error("bad generator point: equation left != right");
	function isWithinCurveOrder(num) {
		return typeof num === "bigint" && _0n < num && num < CURVE.n;
	}
	function assertGE(num) {
		if (!isWithinCurveOrder(num)) throw new Error("Expected valid bigint: 0 < bigint < curve.n");
	}
	function normPrivateKeyToScalar(key) {
		const { allowedPrivateKeyLengths: lengths, nByteLength, wrapPrivateKey, n } = CURVE;
		if (lengths && typeof key !== "bigint") {
			if (key instanceof Uint8Array) key = bytesToHex(key);
			if (typeof key !== "string" || !lengths.includes(key.length)) throw new Error("Invalid key");
			key = key.padStart(nByteLength * 2, "0");
		}
		let num;
		try {
			num = typeof key === "bigint" ? key : bytesToNumberBE(ensureBytes("private key", key, nByteLength));
		} catch (error) {
			throw new Error(`private key must be ${nByteLength} bytes, hex or bigint, not ${typeof key}`);
		}
		if (wrapPrivateKey) num = mod(num, n);
		assertGE(num);
		return num;
	}
	const pointPrecomputes = /* @__PURE__ */ new Map();
	function assertPrjPoint(other) {
		if (!(other instanceof Point)) throw new Error("ProjectivePoint expected");
	}
	/**
	* Projective Point works in 3d / projective (homogeneous) coordinates: (x, y, z) ∋ (x=x/z, y=y/z)
	* Default Point works in 2d / affine coordinates: (x, y)
	* We're doing calculations in projective, because its operations don't require costly inversion.
	*/
	class Point {
		constructor(px, py, pz) {
			this.px = px;
			this.py = py;
			this.pz = pz;
			if (px == null || !Fp.isValid(px)) throw new Error("x required");
			if (py == null || !Fp.isValid(py)) throw new Error("y required");
			if (pz == null || !Fp.isValid(pz)) throw new Error("z required");
		}
		static fromAffine(p) {
			const { x, y } = p || {};
			if (!p || !Fp.isValid(x) || !Fp.isValid(y)) throw new Error("invalid affine point");
			if (p instanceof Point) throw new Error("projective point not allowed");
			const is0 = (i) => Fp.eql(i, Fp.ZERO);
			if (is0(x) && is0(y)) return Point.ZERO;
			return new Point(x, y, Fp.ONE);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		/**
		* Takes a bunch of Projective Points but executes only one
		* inversion on all of them. Inversion is very slow operation,
		* so this improves performance massively.
		* Optimization: converts a list of projective points to a list of identical points with Z=1.
		*/
		static normalizeZ(points) {
			const toInv = Fp.invertBatch(points.map((p) => p.pz));
			return points.map((p, i) => p.toAffine(toInv[i])).map(Point.fromAffine);
		}
		/**
		* Converts hash string or Uint8Array to Point.
		* @param hex short/long ECDSA hex
		*/
		static fromHex(hex) {
			const P = Point.fromAffine(fromBytes(ensureBytes("pointHex", hex)));
			P.assertValidity();
			return P;
		}
		static fromPrivateKey(privateKey) {
			return Point.BASE.multiply(normPrivateKeyToScalar(privateKey));
		}
		_setWindowSize(windowSize) {
			this._WINDOW_SIZE = windowSize;
			pointPrecomputes.delete(this);
		}
		assertValidity() {
			if (this.is0()) {
				if (CURVE.allowInfinityPoint && !Fp.is0(this.py)) return;
				throw new Error("bad point: ZERO");
			}
			const { x, y } = this.toAffine();
			if (!Fp.isValid(x) || !Fp.isValid(y)) throw new Error("bad point: x or y not FE");
			const left = Fp.sqr(y);
			const right = weierstrassEquation(x);
			if (!Fp.eql(left, right)) throw new Error("bad point: equation left != right");
			if (!this.isTorsionFree()) throw new Error("bad point: not in prime-order subgroup");
		}
		hasEvenY() {
			const { y } = this.toAffine();
			if (Fp.isOdd) return !Fp.isOdd(y);
			throw new Error("Field doesn't support isOdd");
		}
		/**
		* Compare one point to another.
		*/
		equals(other) {
			assertPrjPoint(other);
			const { px: X1, py: Y1, pz: Z1 } = this;
			const { px: X2, py: Y2, pz: Z2 } = other;
			const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
			const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
			return U1 && U2;
		}
		/**
		* Flips point to one corresponding to (x, -y) in Affine coordinates.
		*/
		negate() {
			return new Point(this.px, Fp.neg(this.py), this.pz);
		}
		double() {
			const { a, b } = CURVE;
			const b3 = Fp.mul(b, _3n);
			const { px: X1, py: Y1, pz: Z1 } = this;
			let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
			let t0 = Fp.mul(X1, X1);
			let t1 = Fp.mul(Y1, Y1);
			let t2 = Fp.mul(Z1, Z1);
			let t3 = Fp.mul(X1, Y1);
			t3 = Fp.add(t3, t3);
			Z3 = Fp.mul(X1, Z1);
			Z3 = Fp.add(Z3, Z3);
			X3 = Fp.mul(a, Z3);
			Y3 = Fp.mul(b3, t2);
			Y3 = Fp.add(X3, Y3);
			X3 = Fp.sub(t1, Y3);
			Y3 = Fp.add(t1, Y3);
			Y3 = Fp.mul(X3, Y3);
			X3 = Fp.mul(t3, X3);
			Z3 = Fp.mul(b3, Z3);
			t2 = Fp.mul(a, t2);
			t3 = Fp.sub(t0, t2);
			t3 = Fp.mul(a, t3);
			t3 = Fp.add(t3, Z3);
			Z3 = Fp.add(t0, t0);
			t0 = Fp.add(Z3, t0);
			t0 = Fp.add(t0, t2);
			t0 = Fp.mul(t0, t3);
			Y3 = Fp.add(Y3, t0);
			t2 = Fp.mul(Y1, Z1);
			t2 = Fp.add(t2, t2);
			t0 = Fp.mul(t2, t3);
			X3 = Fp.sub(X3, t0);
			Z3 = Fp.mul(t2, t1);
			Z3 = Fp.add(Z3, Z3);
			Z3 = Fp.add(Z3, Z3);
			return new Point(X3, Y3, Z3);
		}
		add(other) {
			assertPrjPoint(other);
			const { px: X1, py: Y1, pz: Z1 } = this;
			const { px: X2, py: Y2, pz: Z2 } = other;
			let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
			const a = CURVE.a;
			const b3 = Fp.mul(CURVE.b, _3n);
			let t0 = Fp.mul(X1, X2);
			let t1 = Fp.mul(Y1, Y2);
			let t2 = Fp.mul(Z1, Z2);
			let t3 = Fp.add(X1, Y1);
			let t4 = Fp.add(X2, Y2);
			t3 = Fp.mul(t3, t4);
			t4 = Fp.add(t0, t1);
			t3 = Fp.sub(t3, t4);
			t4 = Fp.add(X1, Z1);
			let t5 = Fp.add(X2, Z2);
			t4 = Fp.mul(t4, t5);
			t5 = Fp.add(t0, t2);
			t4 = Fp.sub(t4, t5);
			t5 = Fp.add(Y1, Z1);
			X3 = Fp.add(Y2, Z2);
			t5 = Fp.mul(t5, X3);
			X3 = Fp.add(t1, t2);
			t5 = Fp.sub(t5, X3);
			Z3 = Fp.mul(a, t4);
			X3 = Fp.mul(b3, t2);
			Z3 = Fp.add(X3, Z3);
			X3 = Fp.sub(t1, Z3);
			Z3 = Fp.add(t1, Z3);
			Y3 = Fp.mul(X3, Z3);
			t1 = Fp.add(t0, t0);
			t1 = Fp.add(t1, t0);
			t2 = Fp.mul(a, t2);
			t4 = Fp.mul(b3, t4);
			t1 = Fp.add(t1, t2);
			t2 = Fp.sub(t0, t2);
			t2 = Fp.mul(a, t2);
			t4 = Fp.add(t4, t2);
			t0 = Fp.mul(t1, t4);
			Y3 = Fp.add(Y3, t0);
			t0 = Fp.mul(t5, t4);
			X3 = Fp.mul(t3, X3);
			X3 = Fp.sub(X3, t0);
			t0 = Fp.mul(t3, t1);
			Z3 = Fp.mul(t5, Z3);
			Z3 = Fp.add(Z3, t0);
			return new Point(X3, Y3, Z3);
		}
		subtract(other) {
			return this.add(other.negate());
		}
		is0() {
			return this.equals(Point.ZERO);
		}
		wNAF(n) {
			return wnaf.wNAFCached(this, pointPrecomputes, n, (comp) => {
				const toInv = Fp.invertBatch(comp.map((p) => p.pz));
				return comp.map((p, i) => p.toAffine(toInv[i])).map(Point.fromAffine);
			});
		}
		/**
		* Non-constant-time multiplication. Uses double-and-add algorithm.
		* It's faster, but should only be used when you don't care about
		* an exposed private key e.g. sig verification, which works over *public* keys.
		*/
		multiplyUnsafe(n) {
			const I = Point.ZERO;
			if (n === _0n) return I;
			assertGE(n);
			if (n === _1n$1) return this;
			const { endo } = CURVE;
			if (!endo) return wnaf.unsafeLadder(this, n);
			let { k1neg, k1, k2neg, k2 } = endo.splitScalar(n);
			let k1p = I;
			let k2p = I;
			let d = this;
			while (k1 > _0n || k2 > _0n) {
				if (k1 & _1n$1) k1p = k1p.add(d);
				if (k2 & _1n$1) k2p = k2p.add(d);
				d = d.double();
				k1 >>= _1n$1;
				k2 >>= _1n$1;
			}
			if (k1neg) k1p = k1p.negate();
			if (k2neg) k2p = k2p.negate();
			k2p = new Point(Fp.mul(k2p.px, endo.beta), k2p.py, k2p.pz);
			return k1p.add(k2p);
		}
		/**
		* Constant time multiplication.
		* Uses wNAF method. Windowed method may be 10% faster,
		* but takes 2x longer to generate and consumes 2x memory.
		* Uses precomputes when available.
		* Uses endomorphism for Koblitz curves.
		* @param scalar by which the point would be multiplied
		* @returns New point
		*/
		multiply(scalar) {
			assertGE(scalar);
			let n = scalar;
			let point, fake;
			const { endo } = CURVE;
			if (endo) {
				const { k1neg, k1, k2neg, k2 } = endo.splitScalar(n);
				let { p: k1p, f: f1p } = this.wNAF(k1);
				let { p: k2p, f: f2p } = this.wNAF(k2);
				k1p = wnaf.constTimeNegate(k1neg, k1p);
				k2p = wnaf.constTimeNegate(k2neg, k2p);
				k2p = new Point(Fp.mul(k2p.px, endo.beta), k2p.py, k2p.pz);
				point = k1p.add(k2p);
				fake = f1p.add(f2p);
			} else {
				const { p, f } = this.wNAF(n);
				point = p;
				fake = f;
			}
			return Point.normalizeZ([point, fake])[0];
		}
		/**
		* Efficiently calculate `aP + bQ`. Unsafe, can expose private key, if used incorrectly.
		* Not using Strauss-Shamir trick: precomputation tables are faster.
		* The trick could be useful if both P and Q are not G (not in our case).
		* @returns non-zero affine point
		*/
		multiplyAndAddUnsafe(Q, a, b) {
			const G = Point.BASE;
			const mul = (P, a) => a === _0n || a === _1n$1 || !P.equals(G) ? P.multiplyUnsafe(a) : P.multiply(a);
			const sum = mul(this, a).add(mul(Q, b));
			return sum.is0() ? void 0 : sum;
		}
		toAffine(iz) {
			const { px: x, py: y, pz: z } = this;
			const is0 = this.is0();
			if (iz == null) iz = is0 ? Fp.ONE : Fp.inv(z);
			const ax = Fp.mul(x, iz);
			const ay = Fp.mul(y, iz);
			const zz = Fp.mul(z, iz);
			if (is0) return {
				x: Fp.ZERO,
				y: Fp.ZERO
			};
			if (!Fp.eql(zz, Fp.ONE)) throw new Error("invZ was invalid");
			return {
				x: ax,
				y: ay
			};
		}
		isTorsionFree() {
			const { h: cofactor, isTorsionFree } = CURVE;
			if (cofactor === _1n$1) return true;
			if (isTorsionFree) return isTorsionFree(Point, this);
			throw new Error("isTorsionFree() has not been declared for the elliptic curve");
		}
		clearCofactor() {
			const { h: cofactor, clearCofactor } = CURVE;
			if (cofactor === _1n$1) return this;
			if (clearCofactor) return clearCofactor(Point, this);
			return this.multiplyUnsafe(CURVE.h);
		}
		toRawBytes(isCompressed = true) {
			this.assertValidity();
			return toBytes(Point, this, isCompressed);
		}
		toHex(isCompressed = true) {
			return bytesToHex(this.toRawBytes(isCompressed));
		}
	}
	Point.BASE = new Point(CURVE.Gx, CURVE.Gy, Fp.ONE);
	Point.ZERO = new Point(Fp.ZERO, Fp.ONE, Fp.ZERO);
	const _bits = CURVE.nBitLength;
	const wnaf = wNAF(Point, CURVE.endo ? Math.ceil(_bits / 2) : _bits);
	return {
		CURVE,
		ProjectivePoint: Point,
		normPrivateKeyToScalar,
		weierstrassEquation,
		isWithinCurveOrder
	};
}
function validateOpts(curve) {
	const opts = validateBasic(curve);
	validateObject(opts, {
		hash: "hash",
		hmac: "function",
		randomBytes: "function"
	}, {
		bits2int: "function",
		bits2int_modN: "function",
		lowS: "boolean"
	});
	return Object.freeze({
		lowS: true,
		...opts
	});
}
function weierstrass(curveDef) {
	const CURVE = validateOpts(curveDef);
	const { Fp, n: CURVE_ORDER } = CURVE;
	const compressedLen = Fp.BYTES + 1;
	const uncompressedLen = 2 * Fp.BYTES + 1;
	function isValidFieldElement(num) {
		return _0n < num && num < Fp.ORDER;
	}
	function modN(a) {
		return mod(a, CURVE_ORDER);
	}
	function invN(a) {
		return invert(a, CURVE_ORDER);
	}
	const { ProjectivePoint: Point, normPrivateKeyToScalar, weierstrassEquation, isWithinCurveOrder } = weierstrassPoints({
		...CURVE,
		toBytes(_c, point, isCompressed) {
			const a = point.toAffine();
			const x = Fp.toBytes(a.x);
			const cat = concatBytes;
			if (isCompressed) return cat(Uint8Array.from([point.hasEvenY() ? 2 : 3]), x);
			else return cat(Uint8Array.from([4]), x, Fp.toBytes(a.y));
		},
		fromBytes(bytes) {
			const len = bytes.length;
			const head = bytes[0];
			const tail = bytes.subarray(1);
			if (len === compressedLen && (head === 2 || head === 3)) {
				const x = bytesToNumberBE(tail);
				if (!isValidFieldElement(x)) throw new Error("Point is not on curve");
				const y2 = weierstrassEquation(x);
				let y = Fp.sqrt(y2);
				const isYOdd = (y & _1n$1) === _1n$1;
				if ((head & 1) === 1 !== isYOdd) y = Fp.neg(y);
				return {
					x,
					y
				};
			} else if (len === uncompressedLen && head === 4) return {
				x: Fp.fromBytes(tail.subarray(0, Fp.BYTES)),
				y: Fp.fromBytes(tail.subarray(Fp.BYTES, 2 * Fp.BYTES))
			};
			else throw new Error(`Point of length ${len} was invalid. Expected ${compressedLen} compressed bytes or ${uncompressedLen} uncompressed bytes`);
		}
	});
	const numToNByteStr = (num) => bytesToHex(numberToBytesBE(num, CURVE.nByteLength));
	function isBiggerThanHalfOrder(number) {
		return number > CURVE_ORDER >> _1n$1;
	}
	function normalizeS(s) {
		return isBiggerThanHalfOrder(s) ? modN(-s) : s;
	}
	const slcNum = (b, from, to) => bytesToNumberBE(b.slice(from, to));
	/**
	* ECDSA signature with its (r, s) properties. Supports DER & compact representations.
	*/
	class Signature {
		constructor(r, s, recovery) {
			this.r = r;
			this.s = s;
			this.recovery = recovery;
			this.assertValidity();
		}
		static fromCompact(hex) {
			const l = CURVE.nByteLength;
			hex = ensureBytes("compactSignature", hex, l * 2);
			return new Signature(slcNum(hex, 0, l), slcNum(hex, l, 2 * l));
		}
		static fromDER(hex) {
			const { r, s } = DER.toSig(ensureBytes("DER", hex));
			return new Signature(r, s);
		}
		assertValidity() {
			if (!isWithinCurveOrder(this.r)) throw new Error("r must be 0 < r < CURVE.n");
			if (!isWithinCurveOrder(this.s)) throw new Error("s must be 0 < s < CURVE.n");
		}
		addRecoveryBit(recovery) {
			return new Signature(this.r, this.s, recovery);
		}
		recoverPublicKey(msgHash) {
			const { r, s, recovery: rec } = this;
			const h = bits2int_modN(ensureBytes("msgHash", msgHash));
			if (rec == null || ![
				0,
				1,
				2,
				3
			].includes(rec)) throw new Error("recovery id invalid");
			const radj = rec === 2 || rec === 3 ? r + CURVE.n : r;
			if (radj >= Fp.ORDER) throw new Error("recovery id 2 or 3 invalid");
			const prefix = (rec & 1) === 0 ? "02" : "03";
			const R = Point.fromHex(prefix + numToNByteStr(radj));
			const ir = invN(radj);
			const u1 = modN(-h * ir);
			const u2 = modN(s * ir);
			const Q = Point.BASE.multiplyAndAddUnsafe(R, u1, u2);
			if (!Q) throw new Error("point at infinify");
			Q.assertValidity();
			return Q;
		}
		hasHighS() {
			return isBiggerThanHalfOrder(this.s);
		}
		normalizeS() {
			return this.hasHighS() ? new Signature(this.r, modN(-this.s), this.recovery) : this;
		}
		toDERRawBytes() {
			return hexToBytes(this.toDERHex());
		}
		toDERHex() {
			return DER.hexFromSig({
				r: this.r,
				s: this.s
			});
		}
		toCompactRawBytes() {
			return hexToBytes(this.toCompactHex());
		}
		toCompactHex() {
			return numToNByteStr(this.r) + numToNByteStr(this.s);
		}
	}
	const utils = {
		isValidPrivateKey(privateKey) {
			try {
				normPrivateKeyToScalar(privateKey);
				return true;
			} catch (error) {
				return false;
			}
		},
		normPrivateKeyToScalar,
		/**
		* Produces cryptographically secure private key from random of size
		* (groupLen + ceil(groupLen / 2)) with modulo bias being negligible.
		*/
		randomPrivateKey: () => {
			const length = getMinHashLength(CURVE.n);
			return mapHashToField(CURVE.randomBytes(length), CURVE.n);
		},
		/**
		* Creates precompute table for an arbitrary EC point. Makes point "cached".
		* Allows to massively speed-up `point.multiply(scalar)`.
		* @returns cached point
		* @example
		* const fast = utils.precompute(8, ProjectivePoint.fromHex(someonesPubKey));
		* fast.multiply(privKey); // much faster ECDH now
		*/
		precompute(windowSize = 8, point = Point.BASE) {
			point._setWindowSize(windowSize);
			point.multiply(BigInt(3));
			return point;
		}
	};
	/**
	* Computes public key for a private key. Checks for validity of the private key.
	* @param privateKey private key
	* @param isCompressed whether to return compact (default), or full key
	* @returns Public key, full when isCompressed=false; short when isCompressed=true
	*/
	function getPublicKey(privateKey, isCompressed = true) {
		return Point.fromPrivateKey(privateKey).toRawBytes(isCompressed);
	}
	/**
	* Quick and dirty check for item being public key. Does not validate hex, or being on-curve.
	*/
	function isProbPub(item) {
		const arr = item instanceof Uint8Array;
		const str = typeof item === "string";
		const len = (arr || str) && item.length;
		if (arr) return len === compressedLen || len === uncompressedLen;
		if (str) return len === 2 * compressedLen || len === 2 * uncompressedLen;
		if (item instanceof Point) return true;
		return false;
	}
	/**
	* ECDH (Elliptic Curve Diffie Hellman).
	* Computes shared public key from private key and public key.
	* Checks: 1) private key validity 2) shared key is on-curve.
	* Does NOT hash the result.
	* @param privateA private key
	* @param publicB different public key
	* @param isCompressed whether to return compact (default), or full key
	* @returns shared public key
	*/
	function getSharedSecret(privateA, publicB, isCompressed = true) {
		if (isProbPub(privateA)) throw new Error("first arg must be private key");
		if (!isProbPub(publicB)) throw new Error("second arg must be public key");
		return Point.fromHex(publicB).multiply(normPrivateKeyToScalar(privateA)).toRawBytes(isCompressed);
	}
	const bits2int = CURVE.bits2int || function(bytes) {
		const num = bytesToNumberBE(bytes);
		const delta = bytes.length * 8 - CURVE.nBitLength;
		return delta > 0 ? num >> BigInt(delta) : num;
	};
	const bits2int_modN = CURVE.bits2int_modN || function(bytes) {
		return modN(bits2int(bytes));
	};
	const ORDER_MASK = bitMask(CURVE.nBitLength);
	/**
	* Converts to bytes. Checks if num in `[0..ORDER_MASK-1]` e.g.: `[0..2^256-1]`.
	*/
	function int2octets(num) {
		if (typeof num !== "bigint") throw new Error("bigint expected");
		if (!(_0n <= num && num < ORDER_MASK)) throw new Error(`bigint expected < 2^${CURVE.nBitLength}`);
		return numberToBytesBE(num, CURVE.nByteLength);
	}
	function prepSig(msgHash, privateKey, opts = defaultSigOpts) {
		if (["recovered", "canonical"].some((k) => k in opts)) throw new Error("sign() legacy options not supported");
		const { hash, randomBytes } = CURVE;
		let { lowS, prehash, extraEntropy: ent } = opts;
		if (lowS == null) lowS = true;
		msgHash = ensureBytes("msgHash", msgHash);
		if (prehash) msgHash = ensureBytes("prehashed msgHash", hash(msgHash));
		const h1int = bits2int_modN(msgHash);
		const d = normPrivateKeyToScalar(privateKey);
		const seedArgs = [int2octets(d), int2octets(h1int)];
		if (ent != null) {
			const e = ent === true ? randomBytes(Fp.BYTES) : ent;
			seedArgs.push(ensureBytes("extraEntropy", e));
		}
		const seed = concatBytes(...seedArgs);
		const m = h1int;
		function k2sig(kBytes) {
			const k = bits2int(kBytes);
			if (!isWithinCurveOrder(k)) return;
			const ik = invN(k);
			const q = Point.BASE.multiply(k).toAffine();
			const r = modN(q.x);
			if (r === _0n) return;
			const s = modN(ik * modN(m + r * d));
			if (s === _0n) return;
			let recovery = (q.x === r ? 0 : 2) | Number(q.y & _1n$1);
			let normS = s;
			if (lowS && isBiggerThanHalfOrder(s)) {
				normS = normalizeS(s);
				recovery ^= 1;
			}
			return new Signature(r, normS, recovery);
		}
		return {
			seed,
			k2sig
		};
	}
	const defaultSigOpts = {
		lowS: CURVE.lowS,
		prehash: false
	};
	const defaultVerOpts = {
		lowS: CURVE.lowS,
		prehash: false
	};
	/**
	* Signs message hash with a private key.
	* ```
	* sign(m, d, k) where
	*   (x, y) = G × k
	*   r = x mod n
	*   s = (m + dr)/k mod n
	* ```
	* @param msgHash NOT message. msg needs to be hashed to `msgHash`, or use `prehash`.
	* @param privKey private key
	* @param opts lowS for non-malleable sigs. extraEntropy for mixing randomness into k. prehash will hash first arg.
	* @returns signature with recovery param
	*/
	function sign(msgHash, privKey, opts = defaultSigOpts) {
		const { seed, k2sig } = prepSig(msgHash, privKey, opts);
		const C = CURVE;
		return createHmacDrbg(C.hash.outputLen, C.nByteLength, C.hmac)(seed, k2sig);
	}
	Point.BASE._setWindowSize(8);
	/**
	* Verifies a signature against message hash and public key.
	* Rejects lowS signatures by default: to override,
	* specify option `{lowS: false}`. Implements section 4.1.4 from https://www.secg.org/sec1-v2.pdf:
	*
	* ```
	* verify(r, s, h, P) where
	*   U1 = hs^-1 mod n
	*   U2 = rs^-1 mod n
	*   R = U1⋅G - U2⋅P
	*   mod(R.x, n) == r
	* ```
	*/
	function verify(signature, msgHash, publicKey, opts = defaultVerOpts) {
		const sg = signature;
		msgHash = ensureBytes("msgHash", msgHash);
		publicKey = ensureBytes("publicKey", publicKey);
		if ("strict" in opts) throw new Error("options.strict was renamed to lowS");
		const { lowS, prehash } = opts;
		let _sig = void 0;
		let P;
		try {
			if (typeof sg === "string" || sg instanceof Uint8Array) try {
				_sig = Signature.fromDER(sg);
			} catch (derError) {
				if (!(derError instanceof DER.Err)) throw derError;
				_sig = Signature.fromCompact(sg);
			}
			else if (typeof sg === "object" && typeof sg.r === "bigint" && typeof sg.s === "bigint") {
				const { r, s } = sg;
				_sig = new Signature(r, s);
			} else throw new Error("PARSE");
			P = Point.fromHex(publicKey);
		} catch (error) {
			if (error.message === "PARSE") throw new Error(`signature must be Signature instance, Uint8Array or hex string`);
			return false;
		}
		if (lowS && _sig.hasHighS()) return false;
		if (prehash) msgHash = CURVE.hash(msgHash);
		const { r, s } = _sig;
		const h = bits2int_modN(msgHash);
		const is = invN(s);
		const u1 = modN(h * is);
		const u2 = modN(r * is);
		const R = Point.BASE.multiplyAndAddUnsafe(P, u1, u2)?.toAffine();
		if (!R) return false;
		return modN(R.x) === r;
	}
	return {
		CURVE,
		getPublicKey,
		getSharedSecret,
		sign,
		verify,
		ProjectivePoint: Point,
		Signature,
		utils
	};
}
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/_shortw_utils.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
function getHash(hash) {
	return {
		hash,
		hmac: (key, ...msgs) => hmac(hash, key, concatBytes$1(...msgs)),
		randomBytes: randomBytes$2
	};
}
function createCurve(curveDef, defHash) {
	const create = (hash) => weierstrass({
		...curveDef,
		...getHash(hash)
	});
	return Object.freeze({
		...create(defHash),
		create
	});
}
// node_modules/.pnpm/@noble+curves@1.2.0/node_modules/@noble/curves/esm/secp256k1.js
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
const secp256k1P = BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f");
const secp256k1N = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
const _1n = BigInt(1);
const _2n = BigInt(2);
const divNearest = (a, b) => (a + b / _2n) / b;
/**
* √n = n^((p+1)/4) for fields p = 3 mod 4. We unwrap the loop and multiply bit-by-bit.
* (P+1n/4n).toString(2) would produce bits [223x 1, 0, 22x 1, 4x 0, 11, 00]
*/
function sqrtMod(y) {
	const P = secp256k1P;
	const _3n = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
	const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
	const b2 = y * y * y % P;
	const b3 = b2 * b2 * y % P;
	const b11 = pow2(pow2(pow2(b3, _3n, P) * b3 % P, _3n, P) * b3 % P, _2n, P) * b2 % P;
	const b22 = pow2(b11, _11n, P) * b11 % P;
	const b44 = pow2(b22, _22n, P) * b22 % P;
	const b88 = pow2(b44, _44n, P) * b44 % P;
	const root = pow2(pow2(pow2(pow2(pow2(pow2(b88, _88n, P) * b88 % P, _44n, P) * b44 % P, _3n, P) * b3 % P, _23n, P) * b22 % P, _6n, P) * b2 % P, _2n, P);
	if (!Fp.eql(Fp.sqr(root), y)) throw new Error("Cannot find square root");
	return root;
}
const Fp = Field(secp256k1P, void 0, void 0, { sqrt: sqrtMod });
const secp256k1 = createCurve({
	a: BigInt(0),
	b: BigInt(7),
	Fp,
	n: secp256k1N,
	Gx: BigInt("55066263022277343669578718895168534326250603453777594175500187360389116729240"),
	Gy: BigInt("32670510020758816978083085130507043184471273380659243275938904335757337482424"),
	h: BigInt(1),
	lowS: true,
	/**
	* secp256k1 belongs to Koblitz curves: it has efficiently computable endomorphism.
	* Endomorphism uses 2x less RAM, speeds up precomputation by 2x and ECDH / key recovery by 20%.
	* For precomputed wNAF it trades off 1/2 init time & 1/3 ram for 20% perf hit.
	* Explanation: https://gist.github.com/paulmillr/eb670806793e84df628a7c434a873066
	*/
	endo: {
		beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
		splitScalar: (k) => {
			const n = secp256k1N;
			const a1 = BigInt("0x3086d221a7d46bcde86c90e49284eb15");
			const b1 = -_1n * BigInt("0xe4437ed6010e88286f547fa90abfe4c3");
			const a2 = BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8");
			const b2 = a1;
			const POW_2_128 = BigInt("0x100000000000000000000000000000000");
			const c1 = divNearest(b2 * k, n);
			const c2 = divNearest(-b1 * k, n);
			let k1 = mod(k - c1 * a1 - c2 * a2, n);
			let k2 = mod(-c1 * b1 - c2 * b2, n);
			const k1neg = k1 > POW_2_128;
			const k2neg = k2 > POW_2_128;
			if (k1neg) k1 = n - k1;
			if (k2neg) k2 = n - k2;
			if (k1 > POW_2_128 || k2 > POW_2_128) throw new Error("splitScalar: Endomorphism failed, k=" + k);
			return {
				k1neg,
				k1,
				k2neg,
				k2
			};
		}
	}
}, sha256$1);
secp256k1.ProjectivePoint;
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/constants/addresses.js
/**
*  A constant for the zero address.
*
*  (**i.e.** ``"0x0000000000000000000000000000000000000000"``)
*/
const ZeroAddress = "0x0000000000000000000000000000000000000000";
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/constants/hashes.js
/**
*  A constant for the zero hash.
*
*  (**i.e.** ``"0x0000000000000000000000000000000000000000000000000000000000000000"``)
*/
const ZeroHash = "0x0000000000000000000000000000000000000000000000000000000000000000";
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/constants/strings.js
/**
*  A constant for the [[link-eip-191]] personal message prefix.
*
*  (**i.e.** ``"\\x19Ethereum Signed Message:\\n"``)
*/
const MessagePrefix = "Ethereum Signed Message:\n";
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/signature.js
const BN_0$4 = BigInt(0);
const BN_1$2 = BigInt(1);
const BN_2$1 = BigInt(2);
const BN_27$1 = BigInt(27);
const BN_28$1 = BigInt(28);
const BN_35$1 = BigInt(35);
const BN_N = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
const BN_N_2 = BN_N / BN_2$1;
const inspect$1 = Symbol.for("nodejs.util.inspect.custom");
const _guard$3 = {};
function toUint256(value) {
	return zeroPadValue(toBeArray(value), 32);
}
/**
*  A Signature  @TODO
*
*
*  @_docloc: api/crypto:Signing
*/
var Signature = class Signature {
	#r;
	#s;
	#v;
	#networkV;
	/**
	*  The ``r`` value for a signature.
	*
	*  This represents the ``x`` coordinate of a "reference" or
	*  challenge point, from which the ``y`` can be computed.
	*/
	get r() {
		return this.#r;
	}
	set r(value) {
		assertArgument(dataLength(value) === 32, "invalid r", "value", value);
		this.#r = hexlify(value);
	}
	/**
	*  The ``s`` value for a signature.
	*/
	get s() {
		assertArgument(parseInt(this.#s.substring(0, 3)) < 8, "non-canonical s; use ._s", "s", this.#s);
		return this.#s;
	}
	set s(_value) {
		assertArgument(dataLength(_value) === 32, "invalid s", "value", _value);
		this.#s = hexlify(_value);
	}
	/**
	*  Return the s value, unchecked for EIP-2 compliance.
	*
	*  This should generally not be used and is for situations where
	*  a non-canonical S value might be relevant, such as Frontier blocks
	*  that were mined prior to EIP-2 or invalid Authorization List
	*  signatures.
	*/
	get _s() {
		return this.#s;
	}
	/**
	*  Returns true if the Signature is valid for [[link-eip-2]] signatures.
	*/
	isValid() {
		return BigInt(this.#s) <= BN_N_2;
	}
	/**
	*  The ``v`` value for a signature.
	*
	*  Since a given ``x`` value for ``r`` has two possible values for
	*  its correspondin ``y``, the ``v`` indicates which of the two ``y``
	*  values to use.
	*
	*  It is normalized to the values ``27`` or ``28`` for legacy
	*  purposes.
	*/
	get v() {
		return this.#v;
	}
	set v(value) {
		const v = getNumber(value, "value");
		assertArgument(v === 27 || v === 28, "invalid v", "v", value);
		this.#v = v;
	}
	/**
	*  The EIP-155 ``v`` for legacy transactions. For non-legacy
	*  transactions, this value is ``null``.
	*/
	get networkV() {
		return this.#networkV;
	}
	/**
	*  The chain ID for EIP-155 legacy transactions. For non-legacy
	*  transactions, this value is ``null``.
	*/
	get legacyChainId() {
		const v = this.networkV;
		if (v == null) return null;
		return Signature.getChainId(v);
	}
	/**
	*  The ``yParity`` for the signature.
	*
	*  See ``v`` for more details on how this value is used.
	*/
	get yParity() {
		return this.v === 27 ? 0 : 1;
	}
	/**
	*  The [[link-eip-2098]] compact representation of the ``yParity``
	*  and ``s`` compacted into a single ``bytes32``.
	*/
	get yParityAndS() {
		const yParityAndS = getBytes(this.s);
		if (this.yParity) yParityAndS[0] |= 128;
		return hexlify(yParityAndS);
	}
	/**
	*  The [[link-eip-2098]] compact representation.
	*/
	get compactSerialized() {
		return concat([this.r, this.yParityAndS]);
	}
	/**
	*  The serialized representation.
	*/
	get serialized() {
		return concat([
			this.r,
			this.s,
			this.yParity ? "0x1c" : "0x1b"
		]);
	}
	/**
	*  @private
	*/
	constructor(guard, r, s, v) {
		assertPrivate(guard, _guard$3, "Signature");
		this.#r = r;
		this.#s = s;
		this.#v = v;
		this.#networkV = null;
	}
	/**
	*  Returns the canonical signature.
	*
	*  This is only necessary when dealing with legacy transaction which
	*  did not enforce canonical S values (i.e. [[link-eip-2]]. Most
	*  developers should never require this.
	*/
	getCanonical() {
		if (this.isValid()) return this;
		const s = BN_N - BigInt(this._s);
		const v = 55 - this.v;
		const result = new Signature(_guard$3, this.r, toUint256(s), v);
		if (this.networkV) result.#networkV = this.networkV;
		return result;
	}
	/**
	*  Returns a new identical [[Signature]].
	*/
	clone() {
		const clone = new Signature(_guard$3, this.r, this._s, this.v);
		if (this.networkV) clone.#networkV = this.networkV;
		return clone;
	}
	/**
	*  Returns a representation that is compatible with ``JSON.stringify``.
	*/
	toJSON() {
		const networkV = this.networkV;
		return {
			_type: "signature",
			networkV: networkV != null ? networkV.toString() : null,
			r: this.r,
			s: this._s,
			v: this.v
		};
	}
	[inspect$1]() {
		return this.toString();
	}
	toString() {
		if (this.isValid()) return `Signature { r: ${this.r}, s: ${this._s}, v: ${this.v} }`;
		return `Signature { r: ${this.r}, s: ${this._s}, v: ${this.v}, valid: false }`;
	}
	/**
	*  Compute the chain ID from the ``v`` in a legacy EIP-155 transactions.
	*
	*  @example:
	*    Signature.getChainId(45)
	*    //_result:
	*
	*    Signature.getChainId(46)
	*    //_result:
	*/
	static getChainId(v) {
		const bv = getBigInt(v, "v");
		if (bv == BN_27$1 || bv == BN_28$1) return BN_0$4;
		assertArgument(bv >= BN_35$1, "invalid EIP-155 v", "v", v);
		return (bv - BN_35$1) / BN_2$1;
	}
	/**
	*  Compute the ``v`` for a chain ID for a legacy EIP-155 transactions.
	*
	*  Legacy transactions which use [[link-eip-155]] hijack the ``v``
	*  property to include the chain ID.
	*
	*  @example:
	*    Signature.getChainIdV(5, 27)
	*    //_result:
	*
	*    Signature.getChainIdV(5, 28)
	*    //_result:
	*
	*/
	static getChainIdV(chainId, v) {
		return getBigInt(chainId) * BN_2$1 + BigInt(35 + v - 27);
	}
	/**
	*  Compute the normalized legacy transaction ``v`` from a ``yParirty``,
	*  a legacy transaction ``v`` or a legacy [[link-eip-155]] transaction.
	*
	*  @example:
	*    // The values 0 and 1 imply v is actually yParity
	*    Signature.getNormalizedV(0)
	*    //_result:
	*
	*    // Legacy non-EIP-1559 transaction (i.e. 27 or 28)
	*    Signature.getNormalizedV(27)
	*    //_result:
	*
	*    // Legacy EIP-155 transaction (i.e. >= 35)
	*    Signature.getNormalizedV(46)
	*    //_result:
	*
	*    // Invalid values throw
	*    Signature.getNormalizedV(5)
	*    //_error:
	*/
	static getNormalizedV(v) {
		const bv = getBigInt(v);
		if (bv === BN_0$4 || bv === BN_27$1) return 27;
		if (bv === BN_1$2 || bv === BN_28$1) return 28;
		assertArgument(bv >= BN_35$1, "invalid v", "v", v);
		return bv & BN_1$2 ? 27 : 28;
	}
	/**
	*  Creates a new [[Signature]].
	*
	*  If no %%sig%% is provided, a new [[Signature]] is created
	*  with default values.
	*
	*  If %%sig%% is a string, it is parsed.
	*/
	static from(sig) {
		function assertError(check, message) {
			assertArgument(check, message, "signature", sig);
		}
		if (sig == null) return new Signature(_guard$3, ZeroHash, ZeroHash, 27);
		if (typeof sig === "string") {
			const bytes = getBytes(sig, "signature");
			if (bytes.length === 64) {
				const r = hexlify(bytes.slice(0, 32));
				const s = bytes.slice(32, 64);
				const v = s[0] & 128 ? 28 : 27;
				s[0] &= 127;
				return new Signature(_guard$3, r, hexlify(s), v);
			}
			if (bytes.length === 65) {
				const r = hexlify(bytes.slice(0, 32));
				const s = hexlify(bytes.slice(32, 64));
				const v = Signature.getNormalizedV(bytes[64]);
				return new Signature(_guard$3, r, s, v);
			}
			assertError(false, "invalid raw signature length");
		}
		if (sig instanceof Signature) return sig.clone();
		const _r = sig.r;
		assertError(_r != null, "missing r");
		const r = toUint256(_r);
		const s = (function(s, yParityAndS) {
			if (s != null) return toUint256(s);
			if (yParityAndS != null) {
				assertError(isHexString(yParityAndS, 32), "invalid yParityAndS");
				const bytes = getBytes(yParityAndS);
				bytes[0] &= 127;
				return hexlify(bytes);
			}
			assertError(false, "missing s");
		})(sig.s, sig.yParityAndS);
		const { networkV, v } = (function(_v, yParityAndS, yParity) {
			if (_v != null) {
				const v = getBigInt(_v);
				return {
					networkV: v >= BN_35$1 ? v : void 0,
					v: Signature.getNormalizedV(v)
				};
			}
			if (yParityAndS != null) {
				assertError(isHexString(yParityAndS, 32), "invalid yParityAndS");
				return { v: getBytes(yParityAndS)[0] & 128 ? 28 : 27 };
			}
			if (yParity != null) {
				switch (getNumber(yParity, "sig.yParity")) {
					case 0: return { v: 27 };
					case 1: return { v: 28 };
				}
				assertError(false, "invalid yParity");
			}
			assertError(false, "missing v");
		})(sig.v, sig.yParityAndS, sig.yParity);
		const result = new Signature(_guard$3, r, s, v);
		if (networkV) result.#networkV = networkV;
		assertError(sig.yParity == null || getNumber(sig.yParity, "sig.yParity") === result.yParity, "yParity mismatch");
		assertError(sig.yParityAndS == null || sig.yParityAndS === result.yParityAndS, "yParityAndS mismatch");
		return result;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/crypto/signing-key.js
/**
*  Add details about signing here.
*
*  @_subsection: api/crypto:Signing  [about-signing]
*/
/**
*  A **SigningKey** provides high-level access to the elliptic curve
*  cryptography (ECC) operations and key management.
*/
var SigningKey = class SigningKey {
	#privateKey;
	/**
	*  Creates a new **SigningKey** for %%privateKey%%.
	*/
	constructor(privateKey) {
		assertArgument(dataLength(privateKey) === 32, "invalid private key", "privateKey", "[REDACTED]");
		this.#privateKey = hexlify(privateKey);
	}
	/**
	*  The private key.
	*/
	get privateKey() {
		return this.#privateKey;
	}
	/**
	*  The uncompressed public key.
	*
	* This will always begin with the prefix ``0x04`` and be 132
	* characters long (the ``0x`` prefix and 130 hexadecimal nibbles).
	*/
	get publicKey() {
		return SigningKey.computePublicKey(this.#privateKey);
	}
	/**
	*  The compressed public key.
	*
	*  This will always begin with either the prefix ``0x02`` or ``0x03``
	*  and be 68 characters long (the ``0x`` prefix and 33 hexadecimal
	*  nibbles)
	*/
	get compressedPublicKey() {
		return SigningKey.computePublicKey(this.#privateKey, true);
	}
	/**
	*  Return the signature of the signed %%digest%%.
	*/
	sign(digest) {
		assertArgument(dataLength(digest) === 32, "invalid digest length", "digest", digest);
		const sig = secp256k1.sign(getBytesCopy(digest), getBytesCopy(this.#privateKey), { lowS: true });
		return Signature.from({
			r: toBeHex(sig.r, 32),
			s: toBeHex(sig.s, 32),
			v: sig.recovery ? 28 : 27
		});
	}
	/**
	*  Returns the [[link-wiki-ecdh]] shared secret between this
	*  private key and the %%other%% key.
	*
	*  The %%other%% key may be any type of key, a raw public key,
	*  a compressed/uncompressed pubic key or aprivate key.
	*
	*  Best practice is usually to use a cryptographic hash on the
	*  returned value before using it as a symetric secret.
	*
	*  @example:
	*    sign1 = new SigningKey(id("some-secret-1"))
	*    sign2 = new SigningKey(id("some-secret-2"))
	*
	*    // Notice that privA.computeSharedSecret(pubB)...
	*    sign1.computeSharedSecret(sign2.publicKey)
	*    //_result:
	*
	*    // ...is equal to privB.computeSharedSecret(pubA).
	*    sign2.computeSharedSecret(sign1.publicKey)
	*    //_result:
	*/
	computeSharedSecret(other) {
		const pubKey = SigningKey.computePublicKey(other);
		return hexlify(secp256k1.getSharedSecret(getBytesCopy(this.#privateKey), getBytes(pubKey), false));
	}
	/**
	*  Compute the public key for %%key%%, optionally %%compressed%%.
	*
	*  The %%key%% may be any type of key, a raw public key, a
	*  compressed/uncompressed public key or private key.
	*
	*  @example:
	*    sign = new SigningKey(id("some-secret"));
	*
	*    // Compute the uncompressed public key for a private key
	*    SigningKey.computePublicKey(sign.privateKey)
	*    //_result:
	*
	*    // Compute the compressed public key for a private key
	*    SigningKey.computePublicKey(sign.privateKey, true)
	*    //_result:
	*
	*    // Compute the uncompressed public key
	*    SigningKey.computePublicKey(sign.publicKey, false);
	*    //_result:
	*
	*    // Compute the Compressed a public key
	*    SigningKey.computePublicKey(sign.publicKey, true);
	*    //_result:
	*/
	static computePublicKey(key, compressed) {
		let bytes = getBytes(key, "key");
		if (bytes.length === 32) return hexlify(secp256k1.getPublicKey(bytes, !!compressed));
		if (bytes.length === 64) {
			const pub = /* @__PURE__ */ new Uint8Array(65);
			pub[0] = 4;
			pub.set(bytes, 1);
			bytes = pub;
		}
		return hexlify(secp256k1.ProjectivePoint.fromHex(bytes).toRawBytes(compressed));
	}
	/**
	*  Returns the public key for the private key which produced the
	*  %%signature%% for the given %%digest%%.
	*
	*  @example:
	*    key = new SigningKey(id("some-secret"))
	*    digest = id("hello world")
	*    sig = key.sign(digest)
	*
	*    // Notice the signer public key...
	*    key.publicKey
	*    //_result:
	*
	*    // ...is equal to the recovered public key
	*    SigningKey.recoverPublicKey(digest, sig)
	*    //_result:
	*
	*/
	static recoverPublicKey(digest, signature) {
		assertArgument(dataLength(digest) === 32, "invalid digest length", "digest", digest);
		const sig = Signature.from(signature);
		let secpSig = secp256k1.Signature.fromCompact(getBytesCopy(concat([sig.r, sig.s])));
		secpSig = secpSig.addRecoveryBit(sig.yParity);
		const pubKey = secpSig.recoverPublicKey(getBytesCopy(digest));
		assertArgument(pubKey != null, "invalid signature for digest", "signature", signature);
		return "0x" + pubKey.toHex(false);
	}
	/**
	*  Returns the point resulting from adding the ellipic curve points
	*  %%p0%% and %%p1%%.
	*
	*  This is not a common function most developers should require, but
	*  can be useful for certain privacy-specific techniques.
	*
	*  For example, it is used by [[HDNodeWallet]] to compute child
	*  addresses from parent public keys and chain codes.
	*/
	static addPoints(p0, p1, compressed) {
		const pub0 = secp256k1.ProjectivePoint.fromHex(SigningKey.computePublicKey(p0).substring(2));
		const pub1 = secp256k1.ProjectivePoint.fromHex(SigningKey.computePublicKey(p1).substring(2));
		return "0x" + pub0.add(pub1).toHex(!!compressed);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/address/address.js
const BN_0$3 = BigInt(0);
const BN_36 = BigInt(36);
function getChecksumAddress(address) {
	address = address.toLowerCase();
	const chars = address.substring(2).split("");
	const expanded = /* @__PURE__ */ new Uint8Array(40);
	for (let i = 0; i < 40; i++) expanded[i] = chars[i].charCodeAt(0);
	const hashed = getBytes(keccak256(expanded));
	for (let i = 0; i < 40; i += 2) {
		if (hashed[i >> 1] >> 4 >= 8) chars[i] = chars[i].toUpperCase();
		if ((hashed[i >> 1] & 15) >= 8) chars[i + 1] = chars[i + 1].toUpperCase();
	}
	return "0x" + chars.join("");
}
const ibanLookup = {};
for (let i = 0; i < 10; i++) ibanLookup[String(i)] = String(i);
for (let i = 0; i < 26; i++) ibanLookup[String.fromCharCode(65 + i)] = String(10 + i);
const safeDigits = 15;
function ibanChecksum(address) {
	address = address.toUpperCase();
	address = address.substring(4) + address.substring(0, 2) + "00";
	let expanded = address.split("").map((c) => {
		return ibanLookup[c];
	}).join("");
	while (expanded.length >= safeDigits) {
		let block = expanded.substring(0, safeDigits);
		expanded = parseInt(block, 10) % 97 + expanded.substring(block.length);
	}
	let checksum = String(98 - parseInt(expanded, 10) % 97);
	while (checksum.length < 2) checksum = "0" + checksum;
	return checksum;
}
const Base36 = (function() {
	const result = {};
	for (let i = 0; i < 36; i++) {
		const key = "0123456789abcdefghijklmnopqrstuvwxyz"[i];
		result[key] = BigInt(i);
	}
	return result;
})();
function fromBase36(value) {
	value = value.toLowerCase();
	let result = BN_0$3;
	for (let i = 0; i < value.length; i++) result = result * BN_36 + Base36[value[i]];
	return result;
}
/**
*  Returns a normalized and checksumed address for %%address%%.
*  This accepts non-checksum addresses, checksum addresses and
*  [[getIcapAddress]] formats.
*
*  The checksum in Ethereum uses the capitalization (upper-case
*  vs lower-case) of the characters within an address to encode
*  its checksum, which offers, on average, a checksum of 15-bits.
*
*  If %%address%% contains both upper-case and lower-case, it is
*  assumed to already be a checksum address and its checksum is
*  validated, and if the address fails its expected checksum an
*  error is thrown.
*
*  If you wish the checksum of %%address%% to be ignore, it should
*  be converted to lower-case (i.e. ``.toLowercase()``) before
*  being passed in. This should be a very rare situation though,
*  that you wish to bypass the safegaurds in place to protect
*  against an address that has been incorrectly copied from another
*  source.
*
*  @example:
*    // Adds the checksum (via upper-casing specific letters)
*    getAddress("0x8ba1f109551bd432803012645ac136ddd64dba72")
*    //_result:
*
*    // Converts ICAP address and adds checksum
*    getAddress("XE65GB6LDNXYOFTX0NSV3FUWKOWIXAMJK36");
*    //_result:
*
*    // Throws an error if an address contains mixed case,
*    // but the checksum fails
*    getAddress("0x8Ba1f109551bD432803012645Ac136ddd64DBA72")
*    //_error:
*/
function getAddress(address) {
	assertArgument(typeof address === "string", "invalid address", "address", address);
	if (address.match(/^(0x)?[0-9a-fA-F]{40}$/)) {
		if (!address.startsWith("0x")) address = "0x" + address;
		const result = getChecksumAddress(address);
		assertArgument(!address.match(/([A-F].*[a-f])|([a-f].*[A-F])/) || result === address, "bad address checksum", "address", address);
		return result;
	}
	if (address.match(/^XE[0-9]{2}[0-9A-Za-z]{30,31}$/)) {
		assertArgument(address.substring(2, 4) === ibanChecksum(address), "bad icap checksum", "address", address);
		let result = fromBase36(address.substring(4)).toString(16);
		while (result.length < 40) result = "0" + result;
		return getChecksumAddress("0x" + result);
	}
	assertArgument(false, "invalid address", "address", address);
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/address/checks.js
/**
*  Returns true if %%value%% is an object which implements the
*  [[Addressable]] interface.
*
*  @example:
*    // Wallets and AbstractSigner sub-classes
*    isAddressable(Wallet.createRandom())
*    //_result:
*
*    // Contracts
*    contract = new Contract("dai.tokens.ethers.eth", [ ], provider)
*    isAddressable(contract)
*    //_result:
*/
function isAddressable(value) {
	return value && typeof value.getAddress === "function";
}
async function checkAddress(target, promise) {
	const result = await promise;
	if (result == null || result === "0x0000000000000000000000000000000000000000") {
		assert(typeof target !== "string", "unconfigured name", "UNCONFIGURED_NAME", { value: target });
		assertArgument(false, "invalid AddressLike value; did not resolve to a value address", "target", target);
	}
	return getAddress(result);
}
/**
*  Resolves to an address for the %%target%%, which may be any
*  supported address type, an [[Addressable]] or a Promise which
*  resolves to an address.
*
*  If an ENS name is provided, but that name has not been correctly
*  configured a [[UnconfiguredNameError]] is thrown.
*
*  @example:
*    addr = "0x6B175474E89094C44Da98b954EedeAC495271d0F"
*
*    // Addresses are return synchronously
*    resolveAddress(addr, provider)
*    //_result:
*
*    // Address promises are resolved asynchronously
*    resolveAddress(Promise.resolve(addr))
*    //_result:
*
*    // ENS names are resolved asynchronously
*    resolveAddress("dai.tokens.ethers.eth", provider)
*    //_result:
*
*    // Addressable objects are resolved asynchronously
*    contract = new Contract(addr, [ ])
*    resolveAddress(contract, provider)
*    //_result:
*
*    // Unconfigured ENS names reject
*    resolveAddress("nothing-here.ricmoo.eth", provider)
*    //_error:
*
*    // ENS names require a NameResolver object passed in
*    // (notice the provider was omitted)
*    resolveAddress("nothing-here.ricmoo.eth")
*    //_error:
*/
function resolveAddress(target, resolver) {
	if (typeof target === "string") {
		if (target.match(/^0x[0-9a-f]{40}$/i)) return getAddress(target);
		assert(resolver != null, "ENS resolution requires a provider", "UNSUPPORTED_OPERATION", { operation: "resolveName" });
		return checkAddress(target, resolver.resolveName(target));
	} else if (isAddressable(target)) return checkAddress(target, target.getAddress());
	else if (target && typeof target.then === "function") return checkAddress(target, target);
	assertArgument(false, "unsupported addressable value", "target", target);
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/typed.js
/**
*  A Typed object allows a value to have its type explicitly
*  specified.
*
*  For example, in Solidity, the value ``45`` could represent a
*  ``uint8`` or a ``uint256``. The value ``0x1234`` could represent
*  a ``bytes2`` or ``bytes``.
*
*  Since JavaScript has no meaningful way to explicitly inform any
*  APIs which what the type is, this allows transparent interoperation
*  with Soldity.
*
*  @_subsection: api/abi:Typed Values
*/
const _gaurd = {};
function n(value, width) {
	let signed = false;
	if (width < 0) {
		signed = true;
		width *= -1;
	}
	return new Typed(_gaurd, `${signed ? "" : "u"}int${width}`, value, {
		signed,
		width
	});
}
function b(value, size) {
	return new Typed(_gaurd, `bytes${size ? size : ""}`, value, { size });
}
const _typedSymbol = Symbol.for("_ethers_typed");
/**
*  The **Typed** class to wrap values providing explicit type information.
*/
var Typed = class Typed {
	/**
	*  The type, as a Solidity-compatible type.
	*/
	type;
	/**
	*  The actual value.
	*/
	value;
	#options;
	/**
	*  @_ignore:
	*/
	_typedSymbol;
	/**
	*  @_ignore:
	*/
	constructor(gaurd, type, value, options) {
		if (options == null) options = null;
		assertPrivate(_gaurd, gaurd, "Typed");
		defineProperties(this, {
			_typedSymbol,
			type,
			value
		});
		this.#options = options;
		this.format();
	}
	/**
	*  Format the type as a Human-Readable type.
	*/
	format() {
		if (this.type === "array") throw new Error("");
		else if (this.type === "dynamicArray") throw new Error("");
		else if (this.type === "tuple") return `tuple(${this.value.map((v) => v.format()).join(",")})`;
		return this.type;
	}
	/**
	*  The default value returned by this type.
	*/
	defaultValue() {
		return 0;
	}
	/**
	*  The minimum value for numeric types.
	*/
	minValue() {
		return 0;
	}
	/**
	*  The maximum value for numeric types.
	*/
	maxValue() {
		return 0;
	}
	/**
	*  Returns ``true`` and provides a type guard is this is a [[TypedBigInt]].
	*/
	isBigInt() {
		return !!this.type.match(/^u?int[0-9]+$/);
	}
	/**
	*  Returns ``true`` and provides a type guard is this is a [[TypedData]].
	*/
	isData() {
		return this.type.startsWith("bytes");
	}
	/**
	*  Returns ``true`` and provides a type guard is this is a [[TypedString]].
	*/
	isString() {
		return this.type === "string";
	}
	/**
	*  Returns the tuple name, if this is a tuple. Throws otherwise.
	*/
	get tupleName() {
		if (this.type !== "tuple") throw TypeError("not a tuple");
		return this.#options;
	}
	/**
	*  Returns the length of the array type or ``-1`` if it is dynamic.
	*
	*  Throws if the type is not an array.
	*/
	get arrayLength() {
		if (this.type !== "array") throw TypeError("not an array");
		if (this.#options === true) return -1;
		if (this.#options === false) return this.value.length;
		return null;
	}
	/**
	*  Returns a new **Typed** of %%type%% with the %%value%%.
	*/
	static from(type, value) {
		return new Typed(_gaurd, type, value);
	}
	/**
	*  Return a new ``uint8`` type for %%v%%.
	*/
	static uint8(v) {
		return n(v, 8);
	}
	/**
	*  Return a new ``uint16`` type for %%v%%.
	*/
	static uint16(v) {
		return n(v, 16);
	}
	/**
	*  Return a new ``uint24`` type for %%v%%.
	*/
	static uint24(v) {
		return n(v, 24);
	}
	/**
	*  Return a new ``uint32`` type for %%v%%.
	*/
	static uint32(v) {
		return n(v, 32);
	}
	/**
	*  Return a new ``uint40`` type for %%v%%.
	*/
	static uint40(v) {
		return n(v, 40);
	}
	/**
	*  Return a new ``uint48`` type for %%v%%.
	*/
	static uint48(v) {
		return n(v, 48);
	}
	/**
	*  Return a new ``uint56`` type for %%v%%.
	*/
	static uint56(v) {
		return n(v, 56);
	}
	/**
	*  Return a new ``uint64`` type for %%v%%.
	*/
	static uint64(v) {
		return n(v, 64);
	}
	/**
	*  Return a new ``uint72`` type for %%v%%.
	*/
	static uint72(v) {
		return n(v, 72);
	}
	/**
	*  Return a new ``uint80`` type for %%v%%.
	*/
	static uint80(v) {
		return n(v, 80);
	}
	/**
	*  Return a new ``uint88`` type for %%v%%.
	*/
	static uint88(v) {
		return n(v, 88);
	}
	/**
	*  Return a new ``uint96`` type for %%v%%.
	*/
	static uint96(v) {
		return n(v, 96);
	}
	/**
	*  Return a new ``uint104`` type for %%v%%.
	*/
	static uint104(v) {
		return n(v, 104);
	}
	/**
	*  Return a new ``uint112`` type for %%v%%.
	*/
	static uint112(v) {
		return n(v, 112);
	}
	/**
	*  Return a new ``uint120`` type for %%v%%.
	*/
	static uint120(v) {
		return n(v, 120);
	}
	/**
	*  Return a new ``uint128`` type for %%v%%.
	*/
	static uint128(v) {
		return n(v, 128);
	}
	/**
	*  Return a new ``uint136`` type for %%v%%.
	*/
	static uint136(v) {
		return n(v, 136);
	}
	/**
	*  Return a new ``uint144`` type for %%v%%.
	*/
	static uint144(v) {
		return n(v, 144);
	}
	/**
	*  Return a new ``uint152`` type for %%v%%.
	*/
	static uint152(v) {
		return n(v, 152);
	}
	/**
	*  Return a new ``uint160`` type for %%v%%.
	*/
	static uint160(v) {
		return n(v, 160);
	}
	/**
	*  Return a new ``uint168`` type for %%v%%.
	*/
	static uint168(v) {
		return n(v, 168);
	}
	/**
	*  Return a new ``uint176`` type for %%v%%.
	*/
	static uint176(v) {
		return n(v, 176);
	}
	/**
	*  Return a new ``uint184`` type for %%v%%.
	*/
	static uint184(v) {
		return n(v, 184);
	}
	/**
	*  Return a new ``uint192`` type for %%v%%.
	*/
	static uint192(v) {
		return n(v, 192);
	}
	/**
	*  Return a new ``uint200`` type for %%v%%.
	*/
	static uint200(v) {
		return n(v, 200);
	}
	/**
	*  Return a new ``uint208`` type for %%v%%.
	*/
	static uint208(v) {
		return n(v, 208);
	}
	/**
	*  Return a new ``uint216`` type for %%v%%.
	*/
	static uint216(v) {
		return n(v, 216);
	}
	/**
	*  Return a new ``uint224`` type for %%v%%.
	*/
	static uint224(v) {
		return n(v, 224);
	}
	/**
	*  Return a new ``uint232`` type for %%v%%.
	*/
	static uint232(v) {
		return n(v, 232);
	}
	/**
	*  Return a new ``uint240`` type for %%v%%.
	*/
	static uint240(v) {
		return n(v, 240);
	}
	/**
	*  Return a new ``uint248`` type for %%v%%.
	*/
	static uint248(v) {
		return n(v, 248);
	}
	/**
	*  Return a new ``uint256`` type for %%v%%.
	*/
	static uint256(v) {
		return n(v, 256);
	}
	/**
	*  Return a new ``uint256`` type for %%v%%.
	*/
	static uint(v) {
		return n(v, 256);
	}
	/**
	*  Return a new ``int8`` type for %%v%%.
	*/
	static int8(v) {
		return n(v, -8);
	}
	/**
	*  Return a new ``int16`` type for %%v%%.
	*/
	static int16(v) {
		return n(v, -16);
	}
	/**
	*  Return a new ``int24`` type for %%v%%.
	*/
	static int24(v) {
		return n(v, -24);
	}
	/**
	*  Return a new ``int32`` type for %%v%%.
	*/
	static int32(v) {
		return n(v, -32);
	}
	/**
	*  Return a new ``int40`` type for %%v%%.
	*/
	static int40(v) {
		return n(v, -40);
	}
	/**
	*  Return a new ``int48`` type for %%v%%.
	*/
	static int48(v) {
		return n(v, -48);
	}
	/**
	*  Return a new ``int56`` type for %%v%%.
	*/
	static int56(v) {
		return n(v, -56);
	}
	/**
	*  Return a new ``int64`` type for %%v%%.
	*/
	static int64(v) {
		return n(v, -64);
	}
	/**
	*  Return a new ``int72`` type for %%v%%.
	*/
	static int72(v) {
		return n(v, -72);
	}
	/**
	*  Return a new ``int80`` type for %%v%%.
	*/
	static int80(v) {
		return n(v, -80);
	}
	/**
	*  Return a new ``int88`` type for %%v%%.
	*/
	static int88(v) {
		return n(v, -88);
	}
	/**
	*  Return a new ``int96`` type for %%v%%.
	*/
	static int96(v) {
		return n(v, -96);
	}
	/**
	*  Return a new ``int104`` type for %%v%%.
	*/
	static int104(v) {
		return n(v, -104);
	}
	/**
	*  Return a new ``int112`` type for %%v%%.
	*/
	static int112(v) {
		return n(v, -112);
	}
	/**
	*  Return a new ``int120`` type for %%v%%.
	*/
	static int120(v) {
		return n(v, -120);
	}
	/**
	*  Return a new ``int128`` type for %%v%%.
	*/
	static int128(v) {
		return n(v, -128);
	}
	/**
	*  Return a new ``int136`` type for %%v%%.
	*/
	static int136(v) {
		return n(v, -136);
	}
	/**
	*  Return a new ``int144`` type for %%v%%.
	*/
	static int144(v) {
		return n(v, -144);
	}
	/**
	*  Return a new ``int52`` type for %%v%%.
	*/
	static int152(v) {
		return n(v, -152);
	}
	/**
	*  Return a new ``int160`` type for %%v%%.
	*/
	static int160(v) {
		return n(v, -160);
	}
	/**
	*  Return a new ``int168`` type for %%v%%.
	*/
	static int168(v) {
		return n(v, -168);
	}
	/**
	*  Return a new ``int176`` type for %%v%%.
	*/
	static int176(v) {
		return n(v, -176);
	}
	/**
	*  Return a new ``int184`` type for %%v%%.
	*/
	static int184(v) {
		return n(v, -184);
	}
	/**
	*  Return a new ``int92`` type for %%v%%.
	*/
	static int192(v) {
		return n(v, -192);
	}
	/**
	*  Return a new ``int200`` type for %%v%%.
	*/
	static int200(v) {
		return n(v, -200);
	}
	/**
	*  Return a new ``int208`` type for %%v%%.
	*/
	static int208(v) {
		return n(v, -208);
	}
	/**
	*  Return a new ``int216`` type for %%v%%.
	*/
	static int216(v) {
		return n(v, -216);
	}
	/**
	*  Return a new ``int224`` type for %%v%%.
	*/
	static int224(v) {
		return n(v, -224);
	}
	/**
	*  Return a new ``int232`` type for %%v%%.
	*/
	static int232(v) {
		return n(v, -232);
	}
	/**
	*  Return a new ``int240`` type for %%v%%.
	*/
	static int240(v) {
		return n(v, -240);
	}
	/**
	*  Return a new ``int248`` type for %%v%%.
	*/
	static int248(v) {
		return n(v, -248);
	}
	/**
	*  Return a new ``int256`` type for %%v%%.
	*/
	static int256(v) {
		return n(v, -256);
	}
	/**
	*  Return a new ``int256`` type for %%v%%.
	*/
	static int(v) {
		return n(v, -256);
	}
	/**
	*  Return a new ``bytes1`` type for %%v%%.
	*/
	static bytes1(v) {
		return b(v, 1);
	}
	/**
	*  Return a new ``bytes2`` type for %%v%%.
	*/
	static bytes2(v) {
		return b(v, 2);
	}
	/**
	*  Return a new ``bytes3`` type for %%v%%.
	*/
	static bytes3(v) {
		return b(v, 3);
	}
	/**
	*  Return a new ``bytes4`` type for %%v%%.
	*/
	static bytes4(v) {
		return b(v, 4);
	}
	/**
	*  Return a new ``bytes5`` type for %%v%%.
	*/
	static bytes5(v) {
		return b(v, 5);
	}
	/**
	*  Return a new ``bytes6`` type for %%v%%.
	*/
	static bytes6(v) {
		return b(v, 6);
	}
	/**
	*  Return a new ``bytes7`` type for %%v%%.
	*/
	static bytes7(v) {
		return b(v, 7);
	}
	/**
	*  Return a new ``bytes8`` type for %%v%%.
	*/
	static bytes8(v) {
		return b(v, 8);
	}
	/**
	*  Return a new ``bytes9`` type for %%v%%.
	*/
	static bytes9(v) {
		return b(v, 9);
	}
	/**
	*  Return a new ``bytes10`` type for %%v%%.
	*/
	static bytes10(v) {
		return b(v, 10);
	}
	/**
	*  Return a new ``bytes11`` type for %%v%%.
	*/
	static bytes11(v) {
		return b(v, 11);
	}
	/**
	*  Return a new ``bytes12`` type for %%v%%.
	*/
	static bytes12(v) {
		return b(v, 12);
	}
	/**
	*  Return a new ``bytes13`` type for %%v%%.
	*/
	static bytes13(v) {
		return b(v, 13);
	}
	/**
	*  Return a new ``bytes14`` type for %%v%%.
	*/
	static bytes14(v) {
		return b(v, 14);
	}
	/**
	*  Return a new ``bytes15`` type for %%v%%.
	*/
	static bytes15(v) {
		return b(v, 15);
	}
	/**
	*  Return a new ``bytes16`` type for %%v%%.
	*/
	static bytes16(v) {
		return b(v, 16);
	}
	/**
	*  Return a new ``bytes17`` type for %%v%%.
	*/
	static bytes17(v) {
		return b(v, 17);
	}
	/**
	*  Return a new ``bytes18`` type for %%v%%.
	*/
	static bytes18(v) {
		return b(v, 18);
	}
	/**
	*  Return a new ``bytes19`` type for %%v%%.
	*/
	static bytes19(v) {
		return b(v, 19);
	}
	/**
	*  Return a new ``bytes20`` type for %%v%%.
	*/
	static bytes20(v) {
		return b(v, 20);
	}
	/**
	*  Return a new ``bytes21`` type for %%v%%.
	*/
	static bytes21(v) {
		return b(v, 21);
	}
	/**
	*  Return a new ``bytes22`` type for %%v%%.
	*/
	static bytes22(v) {
		return b(v, 22);
	}
	/**
	*  Return a new ``bytes23`` type for %%v%%.
	*/
	static bytes23(v) {
		return b(v, 23);
	}
	/**
	*  Return a new ``bytes24`` type for %%v%%.
	*/
	static bytes24(v) {
		return b(v, 24);
	}
	/**
	*  Return a new ``bytes25`` type for %%v%%.
	*/
	static bytes25(v) {
		return b(v, 25);
	}
	/**
	*  Return a new ``bytes26`` type for %%v%%.
	*/
	static bytes26(v) {
		return b(v, 26);
	}
	/**
	*  Return a new ``bytes27`` type for %%v%%.
	*/
	static bytes27(v) {
		return b(v, 27);
	}
	/**
	*  Return a new ``bytes28`` type for %%v%%.
	*/
	static bytes28(v) {
		return b(v, 28);
	}
	/**
	*  Return a new ``bytes29`` type for %%v%%.
	*/
	static bytes29(v) {
		return b(v, 29);
	}
	/**
	*  Return a new ``bytes30`` type for %%v%%.
	*/
	static bytes30(v) {
		return b(v, 30);
	}
	/**
	*  Return a new ``bytes31`` type for %%v%%.
	*/
	static bytes31(v) {
		return b(v, 31);
	}
	/**
	*  Return a new ``bytes32`` type for %%v%%.
	*/
	static bytes32(v) {
		return b(v, 32);
	}
	/**
	*  Return a new ``address`` type for %%v%%.
	*/
	static address(v) {
		return new Typed(_gaurd, "address", v);
	}
	/**
	*  Return a new ``bool`` type for %%v%%.
	*/
	static bool(v) {
		return new Typed(_gaurd, "bool", !!v);
	}
	/**
	*  Return a new ``bytes`` type for %%v%%.
	*/
	static bytes(v) {
		return new Typed(_gaurd, "bytes", v);
	}
	/**
	*  Return a new ``string`` type for %%v%%.
	*/
	static string(v) {
		return new Typed(_gaurd, "string", v);
	}
	/**
	*  Return a new ``array`` type for %%v%%, allowing %%dynamic%% length.
	*/
	static array(v, dynamic) {
		throw new Error("not implemented yet");
	}
	/**
	*  Return a new ``tuple`` type for %%v%%, with the optional %%name%%.
	*/
	static tuple(v, name) {
		throw new Error("not implemented yet");
	}
	/**
	*  Return a new ``uint8`` type for %%v%%.
	*/
	static overrides(v) {
		return new Typed(_gaurd, "overrides", Object.assign({}, v));
	}
	/**
	*  Returns true only if %%value%% is a [[Typed]] instance.
	*/
	static isTyped(value) {
		return value && typeof value === "object" && "_typedSymbol" in value && value._typedSymbol === _typedSymbol;
	}
	/**
	*  If the value is a [[Typed]] instance, validates the underlying value
	*  and returns it, otherwise returns value directly.
	*
	*  This is useful for functions that with to accept either a [[Typed]]
	*  object or values.
	*/
	static dereference(value, type) {
		if (Typed.isTyped(value)) {
			if (value.type !== type) throw new Error(`invalid type: expecetd ${type}, got ${value.type}`);
			return value.value;
		}
		return value;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/address.js
/**
*  @_ignore
*/
var AddressCoder = class extends Coder {
	constructor(localName) {
		super("address", "address", localName, false);
	}
	defaultValue() {
		return "0x0000000000000000000000000000000000000000";
	}
	encode(writer, _value) {
		let value = Typed.dereference(_value, "string");
		try {
			value = getAddress(value);
		} catch (error) {
			return this._throwError(error.message, _value);
		}
		return writer.writeValue(value);
	}
	decode(reader) {
		return getAddress(toBeHex(reader.readValue(), 20));
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/anonymous.js
/**
*  Clones the functionality of an existing Coder, but without a localName
*
*  @_ignore
*/
var AnonymousCoder = class extends Coder {
	coder;
	constructor(coder) {
		super(coder.name, coder.type, "_", coder.dynamic);
		this.coder = coder;
	}
	defaultValue() {
		return this.coder.defaultValue();
	}
	encode(writer, value) {
		return this.coder.encode(writer, value);
	}
	decode(reader) {
		return this.coder.decode(reader);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/array.js
/**
*  @_ignore
*/
function pack(writer, coders, values) {
	let arrayValues = [];
	if (Array.isArray(values)) arrayValues = values;
	else if (values && typeof values === "object") {
		let unique = {};
		arrayValues = coders.map((coder) => {
			const name = coder.localName;
			assert(name, "cannot encode object for signature with missing names", "INVALID_ARGUMENT", {
				argument: "values",
				info: { coder },
				value: values
			});
			assert(!unique[name], "cannot encode object for signature with duplicate names", "INVALID_ARGUMENT", {
				argument: "values",
				info: { coder },
				value: values
			});
			unique[name] = true;
			return values[name];
		});
	} else assertArgument(false, "invalid tuple value", "tuple", values);
	assertArgument(coders.length === arrayValues.length, "types/value length mismatch", "tuple", values);
	let staticWriter = new Writer();
	let dynamicWriter = new Writer();
	let updateFuncs = [];
	coders.forEach((coder, index) => {
		let value = arrayValues[index];
		if (coder.dynamic) {
			let dynamicOffset = dynamicWriter.length;
			coder.encode(dynamicWriter, value);
			let updateFunc = staticWriter.writeUpdatableValue();
			updateFuncs.push((baseOffset) => {
				updateFunc(baseOffset + dynamicOffset);
			});
		} else coder.encode(staticWriter, value);
	});
	updateFuncs.forEach((func) => {
		func(staticWriter.length);
	});
	let length = writer.appendWriter(staticWriter);
	length += writer.appendWriter(dynamicWriter);
	return length;
}
/**
*  @_ignore
*/
function unpack(reader, coders) {
	let values = [];
	let keys = [];
	let baseReader = reader.subReader(0);
	coders.forEach((coder) => {
		let value = null;
		if (coder.dynamic) {
			let offset = reader.readIndex();
			let offsetReader = baseReader.subReader(offset);
			try {
				value = coder.decode(offsetReader);
			} catch (error) {
				if (isError(error, "BUFFER_OVERRUN")) throw error;
				value = error;
				value.baseType = coder.name;
				value.name = coder.localName;
				value.type = coder.type;
			}
		} else try {
			value = coder.decode(reader);
		} catch (error) {
			if (isError(error, "BUFFER_OVERRUN")) throw error;
			value = error;
			value.baseType = coder.name;
			value.name = coder.localName;
			value.type = coder.type;
		}
		if (value == void 0) throw new Error("investigate");
		values.push(value);
		keys.push(coder.localName || null);
	});
	return Result.fromItems(values, keys);
}
/**
*  @_ignore
*/
var ArrayCoder = class extends Coder {
	coder;
	length;
	constructor(coder, length, localName) {
		const type = coder.type + "[" + (length >= 0 ? length : "") + "]";
		const dynamic = length === -1 || coder.dynamic;
		super("array", type, localName, dynamic);
		defineProperties(this, {
			coder,
			length
		});
	}
	defaultValue() {
		const defaultChild = this.coder.defaultValue();
		const result = [];
		for (let i = 0; i < this.length; i++) result.push(defaultChild);
		return result;
	}
	encode(writer, _value) {
		const value = Typed.dereference(_value, "array");
		if (!Array.isArray(value)) this._throwError("expected array value", value);
		let count = this.length;
		if (count === -1) {
			count = value.length;
			writer.writeValue(value.length);
		}
		assertArgumentCount(value.length, count, "coder array" + (this.localName ? " " + this.localName : ""));
		let coders = [];
		for (let i = 0; i < value.length; i++) coders.push(this.coder);
		return pack(writer, coders, value);
	}
	decode(reader) {
		let count = this.length;
		if (count === -1) {
			count = reader.readIndex();
			assert(count * 32 <= reader.dataLength, "insufficient data length", "BUFFER_OVERRUN", {
				buffer: reader.bytes,
				offset: count * 32,
				length: reader.dataLength
			});
		}
		let coders = [];
		for (let i = 0; i < count; i++) coders.push(new AnonymousCoder(this.coder));
		return unpack(reader, coders);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/boolean.js
/**
*  @_ignore
*/
var BooleanCoder = class extends Coder {
	constructor(localName) {
		super("bool", "bool", localName, false);
	}
	defaultValue() {
		return false;
	}
	encode(writer, _value) {
		const value = Typed.dereference(_value, "bool");
		return writer.writeValue(value ? 1 : 0);
	}
	decode(reader) {
		return !!reader.readValue();
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/bytes.js
/**
*  @_ignore
*/
var DynamicBytesCoder = class extends Coder {
	constructor(type, localName) {
		super(type, type, localName, true);
	}
	defaultValue() {
		return "0x";
	}
	encode(writer, value) {
		value = getBytesCopy(value);
		let length = writer.writeValue(value.length);
		length += writer.writeBytes(value);
		return length;
	}
	decode(reader) {
		return reader.readBytes(reader.readIndex(), true);
	}
};
/**
*  @_ignore
*/
var BytesCoder = class extends DynamicBytesCoder {
	constructor(localName) {
		super("bytes", localName);
	}
	decode(reader) {
		return hexlify(super.decode(reader));
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/fixed-bytes.js
/**
*  @_ignore
*/
var FixedBytesCoder = class extends Coder {
	size;
	constructor(size, localName) {
		let name = "bytes" + String(size);
		super(name, name, localName, false);
		defineProperties(this, { size }, { size: "number" });
	}
	defaultValue() {
		return "0x0000000000000000000000000000000000000000000000000000000000000000".substring(0, 2 + this.size * 2);
	}
	encode(writer, _value) {
		let data = getBytesCopy(Typed.dereference(_value, this.type));
		if (data.length !== this.size) this._throwError("incorrect data length", _value);
		return writer.writeBytes(data);
	}
	decode(reader) {
		return hexlify(reader.readBytes(this.size));
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/null.js
const Empty = new Uint8Array([]);
/**
*  @_ignore
*/
var NullCoder = class extends Coder {
	constructor(localName) {
		super("null", "", localName, false);
	}
	defaultValue() {
		return null;
	}
	encode(writer, value) {
		if (value != null) this._throwError("not null", value);
		return writer.writeBytes(Empty);
	}
	decode(reader) {
		reader.readBytes(0);
		return null;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/number.js
const BN_0$2 = BigInt(0);
const BN_1$1 = BigInt(1);
const BN_MAX_UINT256$1 = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
/**
*  @_ignore
*/
var NumberCoder = class extends Coder {
	size;
	signed;
	constructor(size, signed, localName) {
		const name = (signed ? "int" : "uint") + size * 8;
		super(name, name, localName, false);
		defineProperties(this, {
			size,
			signed
		}, {
			size: "number",
			signed: "boolean"
		});
	}
	defaultValue() {
		return 0;
	}
	encode(writer, _value) {
		let value = getBigInt(Typed.dereference(_value, this.type));
		let maxUintValue = mask(BN_MAX_UINT256$1, 256);
		if (this.signed) {
			let bounds = mask(maxUintValue, this.size * 8 - 1);
			if (value > bounds || value < -(bounds + BN_1$1)) this._throwError("value out-of-bounds", _value);
			value = toTwos(value, 256);
		} else if (value < BN_0$2 || value > mask(maxUintValue, this.size * 8)) this._throwError("value out-of-bounds", _value);
		return writer.writeValue(value);
	}
	decode(reader) {
		let value = mask(reader.readValue(), this.size * 8);
		if (this.signed) value = fromTwos(value, this.size * 8);
		return value;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/string.js
/**
*  @_ignore
*/
var StringCoder = class extends DynamicBytesCoder {
	constructor(localName) {
		super("string", localName);
	}
	defaultValue() {
		return "";
	}
	encode(writer, _value) {
		return super.encode(writer, toUtf8Bytes(Typed.dereference(_value, "string")));
	}
	decode(reader) {
		return toUtf8String(super.decode(reader));
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/coders/tuple.js
/**
*  @_ignore
*/
var TupleCoder = class extends Coder {
	coders;
	constructor(coders, localName) {
		let dynamic = false;
		const types = [];
		coders.forEach((coder) => {
			if (coder.dynamic) dynamic = true;
			types.push(coder.type);
		});
		const type = "tuple(" + types.join(",") + ")";
		super("tuple", type, localName, dynamic);
		defineProperties(this, { coders: Object.freeze(coders.slice()) });
	}
	defaultValue() {
		const values = [];
		this.coders.forEach((coder) => {
			values.push(coder.defaultValue());
		});
		const uniqueNames = this.coders.reduce((accum, coder) => {
			const name = coder.localName;
			if (name) {
				if (!accum[name]) accum[name] = 0;
				accum[name]++;
			}
			return accum;
		}, {});
		this.coders.forEach((coder, index) => {
			let name = coder.localName;
			if (!name || uniqueNames[name] !== 1) return;
			if (name === "length") name = "_length";
			if (values[name] != null) return;
			values[name] = values[index];
		});
		return Object.freeze(values);
	}
	encode(writer, _value) {
		const value = Typed.dereference(_value, "tuple");
		return pack(writer, this.coders, value);
	}
	decode(reader) {
		return unpack(reader, this.coders);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/transaction/accesslist.js
function accessSetify(addr, storageKeys) {
	return {
		address: getAddress(addr),
		storageKeys: storageKeys.map((storageKey, index) => {
			assertArgument(isHexString(storageKey, 32), "invalid slot", `storageKeys[${index}]`, storageKey);
			return storageKey.toLowerCase();
		})
	};
}
/**
*  Returns a [[AccessList]] from any ethers-supported access-list structure.
*/
function accessListify(value) {
	if (Array.isArray(value)) return value.map((set, index) => {
		if (Array.isArray(set)) {
			assertArgument(set.length === 2, "invalid slot set", `value[${index}]`, set);
			return accessSetify(set[0], set[1]);
		}
		assertArgument(set != null && typeof set === "object", "invalid address-slot set", "value", value);
		return accessSetify(set.address, set.storageKeys);
	});
	assertArgument(value != null && typeof value === "object", "invalid access list", "value", value);
	const result = Object.keys(value).map((addr) => {
		const storageKeys = value[addr].reduce((accum, storageKey) => {
			accum[storageKey] = true;
			return accum;
		}, {});
		return accessSetify(addr, Object.keys(storageKeys).sort());
	});
	result.sort((a, b) => a.address.localeCompare(b.address));
	return result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/transaction/authorization.js
function authorizationify(auth) {
	return {
		address: getAddress(auth.address),
		nonce: getBigInt(auth.nonce != null ? auth.nonce : 0),
		chainId: getBigInt(auth.chainId != null ? auth.chainId : 0),
		signature: Signature.from(auth.signature)
	};
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/transaction/address.js
/**
*  Returns the address for the %%key%%.
*
*  The key may be any standard form of public key or a private key.
*/
function computeAddress(key) {
	let pubkey;
	if (typeof key === "string") pubkey = SigningKey.computePublicKey(key, false);
	else pubkey = key.publicKey;
	return getAddress(keccak256("0x" + pubkey.substring(4)).substring(26));
}
/**
*  Returns the recovered address for the private key that was
*  used to sign %%digest%% that resulted in %%signature%%.
*/
function recoverAddress(digest, signature) {
	return computeAddress(SigningKey.recoverPublicKey(digest, signature));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/transaction/transaction.js
const BN_0$1 = BigInt(0);
const BN_2 = BigInt(2);
const BN_27 = BigInt(27);
const BN_28 = BigInt(28);
const BN_35 = BigInt(35);
const BN_MAX_UINT = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
const inspect = Symbol.for("nodejs.util.inspect.custom");
const BLOB_SIZE = 131072;
const CELL_COUNT = 128;
function getKzgLibrary(kzg) {
	const blobToKzgCommitment = (blob) => {
		if ("computeBlobProof" in kzg) {
			if ("blobToKzgCommitment" in kzg && typeof kzg.blobToKzgCommitment === "function") return getBytes(kzg.blobToKzgCommitment(hexlify(blob)));
		} else if ("blobToKzgCommitment" in kzg && typeof kzg.blobToKzgCommitment === "function") return getBytes(kzg.blobToKzgCommitment(blob));
		if ("blobToKZGCommitment" in kzg && typeof kzg.blobToKZGCommitment === "function") return getBytes(kzg.blobToKZGCommitment(hexlify(blob)));
		assertArgument(false, "unsupported KZG library", "kzg", kzg);
	};
	const computeBlobKzgProof = (blob, commitment) => {
		if ("computeBlobProof" in kzg && typeof kzg.computeBlobProof === "function") return getBytes(kzg.computeBlobProof(hexlify(blob), hexlify(commitment)));
		if ("computeBlobKzgProof" in kzg && typeof kzg.computeBlobKzgProof === "function") return kzg.computeBlobKzgProof(blob, commitment);
		if ("computeBlobKZGProof" in kzg && typeof kzg.computeBlobKZGProof === "function") return getBytes(kzg.computeBlobKZGProof(hexlify(blob), hexlify(commitment)));
		assertArgument(false, "unsupported KZG library", "kzg", kzg);
	};
	return {
		blobToKzgCommitment,
		computeBlobKzgProof
	};
}
function getVersionedHash(version, hash) {
	let versioned = version.toString(16);
	while (versioned.length < 2) versioned = "0" + versioned;
	versioned += sha256(hash).substring(4);
	return "0x" + versioned;
}
function handleAddress(value) {
	if (value === "0x") return null;
	return getAddress(value);
}
function handleAccessList(value, param) {
	try {
		return accessListify(value);
	} catch (error) {
		assertArgument(false, error.message, param, value);
	}
}
function handleAuthorizationList(value, param) {
	try {
		if (!Array.isArray(value)) throw new Error("authorizationList: invalid array");
		const result = [];
		for (let i = 0; i < value.length; i++) {
			const auth = value[i];
			if (!Array.isArray(auth)) throw new Error(`authorization[${i}]: invalid array`);
			if (auth.length !== 6) throw new Error(`authorization[${i}]: wrong length`);
			if (!auth[1]) throw new Error(`authorization[${i}]: null address`);
			result.push({
				address: handleAddress(auth[1]),
				nonce: handleUint(auth[2], "nonce"),
				chainId: handleUint(auth[0], "chainId"),
				signature: Signature.from({
					yParity: handleNumber(auth[3], "yParity"),
					r: zeroPadValue(auth[4], 32),
					s: zeroPadValue(auth[5], 32)
				})
			});
		}
		return result;
	} catch (error) {
		assertArgument(false, error.message, param, value);
	}
}
function handleNumber(_value, param) {
	if (_value === "0x") return 0;
	return getNumber(_value, param);
}
function handleUint(_value, param) {
	if (_value === "0x") return BN_0$1;
	const value = getBigInt(_value, param);
	assertArgument(value <= BN_MAX_UINT, "value exceeds uint size", param, value);
	return value;
}
function formatNumber(_value, name) {
	const value = getBigInt(_value, "value");
	const result = toBeArray(value);
	assertArgument(result.length <= 32, `value too large`, `tx.${name}`, value);
	return result;
}
function formatAccessList(value) {
	return accessListify(value).map((set) => [set.address, set.storageKeys]);
}
function formatAuthorizationList(value) {
	return value.map((a) => {
		return [
			formatNumber(a.chainId, "chainId"),
			a.address,
			formatNumber(a.nonce, "nonce"),
			formatNumber(a.signature.yParity, "yParity"),
			toBeArray(a.signature.r),
			toBeArray(a.signature._s)
		];
	});
}
function formatHashes(value, param) {
	assertArgument(Array.isArray(value), `invalid ${param}`, "value", value);
	for (let i = 0; i < value.length; i++) assertArgument(isHexString(value[i], 32), "invalid ${ param } hash", `value[${i}]`, value[i]);
	return value;
}
function _parseLegacy(data) {
	const fields = decodeRlp(data);
	assertArgument(Array.isArray(fields) && (fields.length === 9 || fields.length === 6), "invalid field count for legacy transaction", "data", data);
	const tx = {
		type: 0,
		nonce: handleNumber(fields[0], "nonce"),
		gasPrice: handleUint(fields[1], "gasPrice"),
		gasLimit: handleUint(fields[2], "gasLimit"),
		to: handleAddress(fields[3]),
		value: handleUint(fields[4], "value"),
		data: hexlify(fields[5]),
		chainId: BN_0$1
	};
	if (fields.length === 6) return tx;
	const v = handleUint(fields[6], "v");
	const r = handleUint(fields[7], "r");
	const s = handleUint(fields[8], "s");
	if (r === BN_0$1 && s === BN_0$1) tx.chainId = v;
	else {
		let chainId = (v - BN_35) / BN_2;
		if (chainId < BN_0$1) chainId = BN_0$1;
		tx.chainId = chainId;
		assertArgument(chainId !== BN_0$1 || v === BN_27 || v === BN_28, "non-canonical legacy v", "v", fields[6]);
		tx.signature = Signature.from({
			r: zeroPadValue(fields[7], 32),
			s: zeroPadValue(fields[8], 32),
			v
		});
	}
	return tx;
}
function _serializeLegacy(tx, sig) {
	const fields = [
		formatNumber(tx.nonce, "nonce"),
		formatNumber(tx.gasPrice || 0, "gasPrice"),
		formatNumber(tx.gasLimit, "gasLimit"),
		tx.to || "0x",
		formatNumber(tx.value, "value"),
		tx.data
	];
	let chainId = BN_0$1;
	if (tx.chainId != BN_0$1) {
		chainId = getBigInt(tx.chainId, "tx.chainId");
		assertArgument(!sig || sig.networkV == null || sig.legacyChainId === chainId, "tx.chainId/sig.v mismatch", "sig", sig);
	} else if (tx.signature) {
		const legacy = tx.signature.legacyChainId;
		if (legacy != null) chainId = legacy;
	}
	if (!sig) {
		if (chainId !== BN_0$1) {
			fields.push(toBeArray(chainId));
			fields.push("0x");
			fields.push("0x");
		}
		return encodeRlp(fields);
	}
	let v = BigInt(27 + sig.yParity);
	if (chainId !== BN_0$1) v = Signature.getChainIdV(chainId, sig.v);
	else if (BigInt(sig.v) !== v) assertArgument(false, "tx.chainId/sig.v mismatch", "sig", sig);
	fields.push(toBeArray(v));
	fields.push(toBeArray(sig.r));
	fields.push(toBeArray(sig._s));
	return encodeRlp(fields);
}
function _parseEipSignature(tx, fields) {
	let yParity;
	try {
		yParity = handleNumber(fields[0], "yParity");
		if (yParity !== 0 && yParity !== 1) throw new Error("bad yParity");
	} catch (error) {
		assertArgument(false, "invalid yParity", "yParity", fields[0]);
	}
	const r = zeroPadValue(fields[1], 32);
	const s = zeroPadValue(fields[2], 32);
	tx.signature = Signature.from({
		r,
		s,
		yParity
	});
}
function _parseEip1559(data) {
	const fields = decodeRlp(getBytes(data).slice(1));
	assertArgument(Array.isArray(fields) && (fields.length === 9 || fields.length === 12), "invalid field count for transaction type: 2", "data", hexlify(data));
	const tx = {
		type: 2,
		chainId: handleUint(fields[0], "chainId"),
		nonce: handleNumber(fields[1], "nonce"),
		maxPriorityFeePerGas: handleUint(fields[2], "maxPriorityFeePerGas"),
		maxFeePerGas: handleUint(fields[3], "maxFeePerGas"),
		gasPrice: null,
		gasLimit: handleUint(fields[4], "gasLimit"),
		to: handleAddress(fields[5]),
		value: handleUint(fields[6], "value"),
		data: hexlify(fields[7]),
		accessList: handleAccessList(fields[8], "accessList")
	};
	if (fields.length === 9) return tx;
	_parseEipSignature(tx, fields.slice(9));
	return tx;
}
function _serializeEip1559(tx, sig) {
	const fields = [
		formatNumber(tx.chainId, "chainId"),
		formatNumber(tx.nonce, "nonce"),
		formatNumber(tx.maxPriorityFeePerGas || 0, "maxPriorityFeePerGas"),
		formatNumber(tx.maxFeePerGas || 0, "maxFeePerGas"),
		formatNumber(tx.gasLimit, "gasLimit"),
		tx.to || "0x",
		formatNumber(tx.value, "value"),
		tx.data,
		formatAccessList(tx.accessList || [])
	];
	if (sig) {
		fields.push(formatNumber(sig.yParity, "yParity"));
		fields.push(toBeArray(sig.r));
		fields.push(toBeArray(sig.s));
	}
	return concat(["0x02", encodeRlp(fields)]);
}
function _parseEip2930(data) {
	const fields = decodeRlp(getBytes(data).slice(1));
	assertArgument(Array.isArray(fields) && (fields.length === 8 || fields.length === 11), "invalid field count for transaction type: 1", "data", hexlify(data));
	const tx = {
		type: 1,
		chainId: handleUint(fields[0], "chainId"),
		nonce: handleNumber(fields[1], "nonce"),
		gasPrice: handleUint(fields[2], "gasPrice"),
		gasLimit: handleUint(fields[3], "gasLimit"),
		to: handleAddress(fields[4]),
		value: handleUint(fields[5], "value"),
		data: hexlify(fields[6]),
		accessList: handleAccessList(fields[7], "accessList")
	};
	if (fields.length === 8) return tx;
	_parseEipSignature(tx, fields.slice(8));
	return tx;
}
function _serializeEip2930(tx, sig) {
	const fields = [
		formatNumber(tx.chainId, "chainId"),
		formatNumber(tx.nonce, "nonce"),
		formatNumber(tx.gasPrice || 0, "gasPrice"),
		formatNumber(tx.gasLimit, "gasLimit"),
		tx.to || "0x",
		formatNumber(tx.value, "value"),
		tx.data,
		formatAccessList(tx.accessList || [])
	];
	if (sig) {
		fields.push(formatNumber(sig.yParity, "recoveryParam"));
		fields.push(toBeArray(sig.r));
		fields.push(toBeArray(sig.s));
	}
	return concat(["0x01", encodeRlp(fields)]);
}
function _parseEip4844(data) {
	let fields = decodeRlp(getBytes(data).slice(1));
	let typeName = "3";
	let blobWrapperVersion = null;
	let blobs = null;
	if (fields.length === 4 && Array.isArray(fields[0])) {
		typeName = "3 (network format)";
		const fBlobs = fields[1], fCommits = fields[2], fProofs = fields[3];
		assertArgument(Array.isArray(fBlobs), "invalid network format: blobs not an array", "fields[1]", fBlobs);
		assertArgument(Array.isArray(fCommits), "invalid network format: commitments not an array", "fields[2]", fCommits);
		assertArgument(Array.isArray(fProofs), "invalid network format: proofs not an array", "fields[3]", fProofs);
		assertArgument(fBlobs.length === fCommits.length, "invalid network format: blobs/commitments length mismatch", "fields", fields);
		assertArgument(fBlobs.length === fProofs.length, "invalid network format: blobs/proofs length mismatch", "fields", fields);
		blobs = [];
		for (let i = 0; i < fields[1].length; i++) blobs.push({
			data: fBlobs[i],
			commitment: fCommits[i],
			proof: fProofs[i]
		});
		fields = fields[0];
	} else if (fields.length === 5 && Array.isArray(fields[0])) {
		typeName = "3 (EIP-7594 network format)";
		blobWrapperVersion = getNumber(fields[1]);
		const fBlobs = fields[2], fCommits = fields[3], fProofs = fields[4];
		assertArgument(blobWrapperVersion === 1, `unsupported EIP-7594 network format version: ${blobWrapperVersion}`, "fields[1]", blobWrapperVersion);
		assertArgument(Array.isArray(fBlobs), "invalid EIP-7594 network format: blobs not an array", "fields[2]", fBlobs);
		assertArgument(Array.isArray(fCommits), "invalid EIP-7594 network format: commitments not an array", "fields[3]", fCommits);
		assertArgument(Array.isArray(fProofs), "invalid EIP-7594 network format: proofs not an array", "fields[4]", fProofs);
		assertArgument(fBlobs.length === fCommits.length, "invalid network format: blobs/commitments length mismatch", "fields", fields);
		assertArgument(fBlobs.length * CELL_COUNT === fProofs.length, "invalid network format: blobs/proofs length mismatch", "fields", fields);
		blobs = [];
		for (let i = 0; i < fBlobs.length; i++) {
			const proof = [];
			for (let j = 0; j < CELL_COUNT; j++) proof.push(fProofs[i * CELL_COUNT + j]);
			blobs.push({
				data: fBlobs[i],
				commitment: fCommits[i],
				proof: concat(proof)
			});
		}
		fields = fields[0];
	}
	assertArgument(Array.isArray(fields) && (fields.length === 11 || fields.length === 14), `invalid field count for transaction type: ${typeName}`, "data", hexlify(data));
	const tx = {
		type: 3,
		chainId: handleUint(fields[0], "chainId"),
		nonce: handleNumber(fields[1], "nonce"),
		maxPriorityFeePerGas: handleUint(fields[2], "maxPriorityFeePerGas"),
		maxFeePerGas: handleUint(fields[3], "maxFeePerGas"),
		gasPrice: null,
		gasLimit: handleUint(fields[4], "gasLimit"),
		to: handleAddress(fields[5]),
		value: handleUint(fields[6], "value"),
		data: hexlify(fields[7]),
		accessList: handleAccessList(fields[8], "accessList"),
		maxFeePerBlobGas: handleUint(fields[9], "maxFeePerBlobGas"),
		blobVersionedHashes: fields[10],
		blobWrapperVersion
	};
	if (blobs) tx.blobs = blobs;
	assertArgument(tx.to != null, `invalid address for transaction type: ${typeName}`, "data", data);
	assertArgument(Array.isArray(tx.blobVersionedHashes), "invalid blobVersionedHashes: must be an array", "data", data);
	for (let i = 0; i < tx.blobVersionedHashes.length; i++) assertArgument(isHexString(tx.blobVersionedHashes[i], 32), `invalid blobVersionedHash at index ${i}: must be length 32`, "data", data);
	if (fields.length === 11) return tx;
	_parseEipSignature(tx, fields.slice(11));
	return tx;
}
function _serializeEip4844(tx, sig, blobs) {
	const fields = [
		formatNumber(tx.chainId, "chainId"),
		formatNumber(tx.nonce, "nonce"),
		formatNumber(tx.maxPriorityFeePerGas || 0, "maxPriorityFeePerGas"),
		formatNumber(tx.maxFeePerGas || 0, "maxFeePerGas"),
		formatNumber(tx.gasLimit, "gasLimit"),
		tx.to || "0x0000000000000000000000000000000000000000",
		formatNumber(tx.value, "value"),
		tx.data,
		formatAccessList(tx.accessList || []),
		formatNumber(tx.maxFeePerBlobGas || 0, "maxFeePerBlobGas"),
		formatHashes(tx.blobVersionedHashes || [], "blobVersionedHashes")
	];
	if (sig) {
		fields.push(formatNumber(sig.yParity, "yParity"));
		fields.push(toBeArray(sig.r));
		fields.push(toBeArray(sig.s));
		if (blobs) {
			if (tx.blobWrapperVersion != null) {
				const wrapperVersion = toBeArray(tx.blobWrapperVersion);
				const cellProofs = [];
				for (const { proof } of blobs) {
					const p = getBytes(proof);
					const cellSize = p.length / CELL_COUNT;
					for (let i = 0; i < p.length; i += cellSize) cellProofs.push(p.subarray(i, i + cellSize));
				}
				return concat(["0x03", encodeRlp([
					fields,
					wrapperVersion,
					blobs.map((b) => b.data),
					blobs.map((b) => b.commitment),
					cellProofs
				])]);
			}
			return concat(["0x03", encodeRlp([
				fields,
				blobs.map((b) => b.data),
				blobs.map((b) => b.commitment),
				blobs.map((b) => b.proof)
			])]);
		}
	}
	return concat(["0x03", encodeRlp(fields)]);
}
function _parseEip7702(data) {
	const fields = decodeRlp(getBytes(data).slice(1));
	assertArgument(Array.isArray(fields) && (fields.length === 10 || fields.length === 13), "invalid field count for transaction type: 4", "data", hexlify(data));
	const tx = {
		type: 4,
		chainId: handleUint(fields[0], "chainId"),
		nonce: handleNumber(fields[1], "nonce"),
		maxPriorityFeePerGas: handleUint(fields[2], "maxPriorityFeePerGas"),
		maxFeePerGas: handleUint(fields[3], "maxFeePerGas"),
		gasPrice: null,
		gasLimit: handleUint(fields[4], "gasLimit"),
		to: handleAddress(fields[5]),
		value: handleUint(fields[6], "value"),
		data: hexlify(fields[7]),
		accessList: handleAccessList(fields[8], "accessList"),
		authorizationList: handleAuthorizationList(fields[9], "authorizationList")
	};
	if (fields.length === 10) return tx;
	_parseEipSignature(tx, fields.slice(10));
	return tx;
}
function _serializeEip7702(tx, sig) {
	const fields = [
		formatNumber(tx.chainId, "chainId"),
		formatNumber(tx.nonce, "nonce"),
		formatNumber(tx.maxPriorityFeePerGas || 0, "maxPriorityFeePerGas"),
		formatNumber(tx.maxFeePerGas || 0, "maxFeePerGas"),
		formatNumber(tx.gasLimit, "gasLimit"),
		tx.to || "0x",
		formatNumber(tx.value, "value"),
		tx.data,
		formatAccessList(tx.accessList || []),
		formatAuthorizationList(tx.authorizationList || [])
	];
	if (sig) {
		fields.push(formatNumber(sig.yParity, "yParity"));
		fields.push(toBeArray(sig.r));
		fields.push(toBeArray(sig.s));
	}
	return concat(["0x04", encodeRlp(fields)]);
}
/**
*  A **Transaction** describes an operation to be executed on
*  Ethereum by an Externally Owned Account (EOA). It includes
*  who (the [[to]] address), what (the [[data]]) and how much (the
*  [[value]] in ether) the operation should entail.
*
*  @example:
*    tx = new Transaction()
*    //_result:
*
*    tx.data = "0x1234";
*    //_result:
*/
var Transaction = class Transaction {
	#type;
	#to;
	#data;
	#nonce;
	#gasLimit;
	#gasPrice;
	#maxPriorityFeePerGas;
	#maxFeePerGas;
	#value;
	#chainId;
	#sig;
	#accessList;
	#maxFeePerBlobGas;
	#blobVersionedHashes;
	#kzg;
	#blobs;
	#auths;
	#blobWrapperVersion;
	/**
	*  The transaction type.
	*
	*  If null, the type will be automatically inferred based on
	*  explicit properties.
	*/
	get type() {
		return this.#type;
	}
	set type(value) {
		switch (value) {
			case null:
				this.#type = null;
				break;
			case 0:
			case "legacy":
				this.#type = 0;
				break;
			case 1:
			case "berlin":
			case "eip-2930":
				this.#type = 1;
				break;
			case 2:
			case "london":
			case "eip-1559":
				this.#type = 2;
				break;
			case 3:
			case "cancun":
			case "eip-4844":
				this.#type = 3;
				break;
			case 4:
			case "pectra":
			case "eip-7702":
				this.#type = 4;
				break;
			default: assertArgument(false, "unsupported transaction type", "type", value);
		}
	}
	/**
	*  The name of the transaction type.
	*/
	get typeName() {
		switch (this.type) {
			case 0: return "legacy";
			case 1: return "eip-2930";
			case 2: return "eip-1559";
			case 3: return "eip-4844";
			case 4: return "eip-7702";
		}
		return null;
	}
	/**
	*  The ``to`` address for the transaction or ``null`` if the
	*  transaction is an ``init`` transaction.
	*/
	get to() {
		const value = this.#to;
		if (value == null && this.type === 3) return ZeroAddress;
		return value;
	}
	set to(value) {
		this.#to = value == null ? null : getAddress(value);
	}
	/**
	*  The transaction nonce.
	*/
	get nonce() {
		return this.#nonce;
	}
	set nonce(value) {
		this.#nonce = getNumber(value, "value");
	}
	/**
	*  The gas limit.
	*/
	get gasLimit() {
		return this.#gasLimit;
	}
	set gasLimit(value) {
		this.#gasLimit = getBigInt(value);
	}
	/**
	*  The gas price.
	*
	*  On legacy networks this defines the fee that will be paid. On
	*  EIP-1559 networks, this should be ``null``.
	*/
	get gasPrice() {
		const value = this.#gasPrice;
		if (value == null && (this.type === 0 || this.type === 1)) return BN_0$1;
		return value;
	}
	set gasPrice(value) {
		this.#gasPrice = value == null ? null : getBigInt(value, "gasPrice");
	}
	/**
	*  The maximum priority fee per unit of gas to pay. On legacy
	*  networks this should be ``null``.
	*/
	get maxPriorityFeePerGas() {
		const value = this.#maxPriorityFeePerGas;
		if (value == null) {
			if (this.type === 2 || this.type === 3) return BN_0$1;
			return null;
		}
		return value;
	}
	set maxPriorityFeePerGas(value) {
		this.#maxPriorityFeePerGas = value == null ? null : getBigInt(value, "maxPriorityFeePerGas");
	}
	/**
	*  The maximum total fee per unit of gas to pay. On legacy
	*  networks this should be ``null``.
	*/
	get maxFeePerGas() {
		const value = this.#maxFeePerGas;
		if (value == null) {
			if (this.type === 2 || this.type === 3) return BN_0$1;
			return null;
		}
		return value;
	}
	set maxFeePerGas(value) {
		this.#maxFeePerGas = value == null ? null : getBigInt(value, "maxFeePerGas");
	}
	/**
	*  The transaction data. For ``init`` transactions this is the
	*  deployment code.
	*/
	get data() {
		return this.#data;
	}
	set data(value) {
		this.#data = hexlify(value);
	}
	/**
	*  The amount of ether (in wei) to send in this transactions.
	*/
	get value() {
		return this.#value;
	}
	set value(value) {
		this.#value = getBigInt(value, "value");
	}
	/**
	*  The chain ID this transaction is valid on.
	*/
	get chainId() {
		return this.#chainId;
	}
	set chainId(value) {
		this.#chainId = getBigInt(value);
	}
	/**
	*  If signed, the signature for this transaction.
	*/
	get signature() {
		return this.#sig || null;
	}
	set signature(value) {
		this.#sig = value == null ? null : Signature.from(value);
	}
	isValid() {
		const sig = this.signature;
		if (sig && !sig.isValid()) return false;
		const auths = this.authorizationList;
		if (auths) {
			for (const auth of auths) if (!auth.signature.isValid()) return false;
		}
		return true;
	}
	/**
	*  The access list.
	*
	*  An access list permits discounted (but pre-paid) access to
	*  bytecode and state variable access within contract execution.
	*/
	get accessList() {
		const value = this.#accessList || null;
		if (value == null) {
			if (this.type === 1 || this.type === 2 || this.type === 3) return [];
			return null;
		}
		return value;
	}
	set accessList(value) {
		this.#accessList = value == null ? null : accessListify(value);
	}
	get authorizationList() {
		const value = this.#auths || null;
		if (value == null) {
			if (this.type === 4) return [];
		}
		return value;
	}
	set authorizationList(auths) {
		this.#auths = auths == null ? null : auths.map((a) => authorizationify(a));
	}
	/**
	*  The max fee per blob gas for Cancun transactions.
	*/
	get maxFeePerBlobGas() {
		const value = this.#maxFeePerBlobGas;
		if (value == null && this.type === 3) return BN_0$1;
		return value;
	}
	set maxFeePerBlobGas(value) {
		this.#maxFeePerBlobGas = value == null ? null : getBigInt(value, "maxFeePerBlobGas");
	}
	/**
	*  The BLOb versioned hashes for Cancun transactions.
	*/
	get blobVersionedHashes() {
		let value = this.#blobVersionedHashes;
		if (value == null && this.type === 3) return [];
		return value;
	}
	set blobVersionedHashes(value) {
		if (value != null) {
			assertArgument(Array.isArray(value), "blobVersionedHashes must be an Array", "value", value);
			value = value.slice();
			for (let i = 0; i < value.length; i++) assertArgument(isHexString(value[i], 32), "invalid blobVersionedHash", `value[${i}]`, value[i]);
		}
		this.#blobVersionedHashes = value;
	}
	/**
	*  The BLObs for the Transaction, if any.
	*
	*  If ``blobs`` is non-``null``, then the [[seriailized]]
	*  will return the network formatted sidecar, otherwise it
	*  will return the standard [[link-eip-2718]] payload. The
	*  [[unsignedSerialized]] is unaffected regardless.
	*
	*  When setting ``blobs``, either fully valid [[Blob]] objects
	*  may be specified (i.e. correctly padded, with correct
	*  committments and proofs) or a raw [[BytesLike]] may
	*  be provided.
	*
	*  If raw [[BytesLike]] are provided, the [[kzg]] property **must**
	*  be already set. The blob will be correctly padded and the
	*  [[KzgLibrary]] will be used to compute the committment and
	*  proof for the blob.
	*
	*  A BLOb is a sequence of field elements, each of which must
	*  be within the BLS field modulo, so some additional processing
	*  may be required to encode arbitrary data to ensure each 32 byte
	*  field is within the valid range.
	*
	*  Setting this automatically populates [[blobVersionedHashes]],
	*  overwriting any existing values. Setting this to ``null``
	*  does **not** remove the [[blobVersionedHashes]], leaving them
	*  present.
	*/
	get blobs() {
		if (this.#blobs == null) return null;
		return this.#blobs.map((b) => Object.assign({}, b));
	}
	set blobs(_blobs) {
		if (_blobs == null) {
			this.#blobs = null;
			return;
		}
		const blobs = [];
		const versionedHashes = [];
		for (let i = 0; i < _blobs.length; i++) {
			const blob = _blobs[i];
			if (isBytesLike(blob)) {
				assert(this.#kzg, "adding a raw blob requires a KZG library", "UNSUPPORTED_OPERATION", { operation: "set blobs()" });
				let data = getBytes(blob);
				assertArgument(data.length <= BLOB_SIZE, "blob is too large", `blobs[${i}]`, blob);
				if (data.length !== BLOB_SIZE) {
					const padded = new Uint8Array(BLOB_SIZE);
					padded.set(data);
					data = padded;
				}
				const commit = this.#kzg.blobToKzgCommitment(data);
				const proof = hexlify(this.#kzg.computeBlobKzgProof(data, commit));
				blobs.push({
					data: hexlify(data),
					commitment: hexlify(commit),
					proof
				});
				versionedHashes.push(getVersionedHash(1, commit));
			} else {
				const data = hexlify(blob.data);
				const commitment = hexlify(blob.commitment);
				const proof = hexlify(blob.proof);
				blobs.push({
					data,
					commitment,
					proof
				});
				versionedHashes.push(getVersionedHash(1, commitment));
			}
		}
		this.#blobs = blobs;
		this.#blobVersionedHashes = versionedHashes;
	}
	get kzg() {
		return this.#kzg;
	}
	set kzg(kzg) {
		if (kzg == null) this.#kzg = null;
		else this.#kzg = getKzgLibrary(kzg);
	}
	get blobWrapperVersion() {
		return this.#blobWrapperVersion;
	}
	set blobWrapperVersion(value) {
		this.#blobWrapperVersion = value;
	}
	/**
	*  Creates a new Transaction with default values.
	*/
	constructor() {
		this.#type = null;
		this.#to = null;
		this.#nonce = 0;
		this.#gasLimit = BN_0$1;
		this.#gasPrice = null;
		this.#maxPriorityFeePerGas = null;
		this.#maxFeePerGas = null;
		this.#data = "0x";
		this.#value = BN_0$1;
		this.#chainId = BN_0$1;
		this.#sig = null;
		this.#accessList = null;
		this.#maxFeePerBlobGas = null;
		this.#blobVersionedHashes = null;
		this.#kzg = null;
		this.#blobs = null;
		this.#auths = null;
		this.#blobWrapperVersion = null;
	}
	/**
	*  The transaction hash, if signed. Otherwise, ``null``.
	*/
	get hash() {
		if (this.signature == null) return null;
		return keccak256(this.#getSerialized(true, false));
	}
	/**
	*  The pre-image hash of this transaction.
	*
	*  This is the digest that a [[Signer]] must sign to authorize
	*  this transaction.
	*/
	get unsignedHash() {
		return keccak256(this.unsignedSerialized);
	}
	/**
	*  The sending address, if signed. Otherwise, ``null``.
	*/
	get from() {
		if (this.signature == null) return null;
		return recoverAddress(this.unsignedHash, this.signature.getCanonical());
	}
	/**
	*  The public key of the sender, if signed. Otherwise, ``null``.
	*/
	get fromPublicKey() {
		if (this.signature == null) return null;
		return SigningKey.recoverPublicKey(this.unsignedHash, this.signature.getCanonical());
	}
	/**
	*  Returns true if signed.
	*
	*  This provides a Type Guard that properties requiring a signed
	*  transaction are non-null.
	*/
	isSigned() {
		return this.signature != null;
	}
	#getSerialized(signed, sidecar) {
		assert(!signed || this.signature != null, "cannot serialize unsigned transaction; maybe you meant .unsignedSerialized", "UNSUPPORTED_OPERATION", { operation: ".serialized" });
		const sig = signed ? this.signature : null;
		switch (this.inferType()) {
			case 0: return _serializeLegacy(this, sig);
			case 1: return _serializeEip2930(this, sig);
			case 2: return _serializeEip1559(this, sig);
			case 3: return _serializeEip4844(this, sig, sidecar ? this.blobs : null);
			case 4: return _serializeEip7702(this, sig);
		}
		assert(false, "unsupported transaction type", "UNSUPPORTED_OPERATION", { operation: ".serialized" });
	}
	/**
	*  The serialized transaction.
	*
	*  This throws if the transaction is unsigned. For the pre-image,
	*  use [[unsignedSerialized]].
	*/
	get serialized() {
		return this.#getSerialized(true, true);
	}
	/**
	*  The transaction pre-image.
	*
	*  The hash of this is the digest which needs to be signed to
	*  authorize this transaction.
	*/
	get unsignedSerialized() {
		return this.#getSerialized(false, false);
	}
	/**
	*  Return the most "likely" type; currently the highest
	*  supported transaction type.
	*/
	inferType() {
		const types = this.inferTypes();
		if (types.indexOf(2) >= 0) return 2;
		return types.pop();
	}
	/**
	*  Validates the explicit properties and returns a list of compatible
	*  transaction types.
	*/
	inferTypes() {
		const hasGasPrice = this.gasPrice != null;
		const hasFee = this.maxFeePerGas != null || this.maxPriorityFeePerGas != null;
		const hasAccessList = this.accessList != null;
		const hasBlob = this.#maxFeePerBlobGas != null || this.#blobVersionedHashes;
		if (this.maxFeePerGas != null && this.maxPriorityFeePerGas != null) assert(this.maxFeePerGas >= this.maxPriorityFeePerGas, "priorityFee cannot be more than maxFee", "BAD_DATA", { value: this });
		assert(!hasFee || this.type !== 0 && this.type !== 1, "transaction type cannot have maxFeePerGas or maxPriorityFeePerGas", "BAD_DATA", { value: this });
		assert(this.type !== 0 || !hasAccessList, "legacy transaction cannot have accessList", "BAD_DATA", { value: this });
		const types = [];
		if (this.type != null) types.push(this.type);
		else if (this.authorizationList && this.authorizationList.length) types.push(4);
		else if (hasFee) types.push(2);
		else if (hasGasPrice) {
			types.push(1);
			if (!hasAccessList) types.push(0);
		} else if (hasAccessList) {
			types.push(1);
			types.push(2);
		} else if (hasBlob && this.to) types.push(3);
		else {
			types.push(0);
			types.push(1);
			types.push(2);
			types.push(3);
		}
		types.sort();
		return types;
	}
	/**
	*  Returns true if this transaction is a legacy transaction (i.e.
	*  ``type === 0``).
	*
	*  This provides a Type Guard that the related properties are
	*  non-null.
	*/
	isLegacy() {
		return this.type === 0;
	}
	/**
	*  Returns true if this transaction is berlin hardform transaction (i.e.
	*  ``type === 1``).
	*
	*  This provides a Type Guard that the related properties are
	*  non-null.
	*/
	isBerlin() {
		return this.type === 1;
	}
	/**
	*  Returns true if this transaction is london hardform transaction (i.e.
	*  ``type === 2``).
	*
	*  This provides a Type Guard that the related properties are
	*  non-null.
	*/
	isLondon() {
		return this.type === 2;
	}
	/**
	*  Returns true if this transaction is an [[link-eip-4844]] BLOB
	*  transaction.
	*
	*  This provides a Type Guard that the related properties are
	*  non-null.
	*/
	isCancun() {
		return this.type === 3;
	}
	/**
	*  Create a copy of this transaciton.
	*/
	clone() {
		return Transaction.from(this);
	}
	/**
	*  Return a JSON-friendly object.
	*/
	toJSON() {
		const s = (v) => {
			if (v == null) return null;
			return v.toString();
		};
		return {
			type: this.type,
			to: this.to,
			data: this.data,
			nonce: this.nonce,
			gasLimit: s(this.gasLimit),
			gasPrice: s(this.gasPrice),
			maxPriorityFeePerGas: s(this.maxPriorityFeePerGas),
			maxFeePerGas: s(this.maxFeePerGas),
			value: s(this.value),
			chainId: s(this.chainId),
			sig: this.signature ? this.signature.toJSON() : null,
			accessList: this.accessList
		};
	}
	[inspect]() {
		return this.toString();
	}
	toString() {
		const output = [];
		const add = (key) => {
			let value = this[key];
			if (typeof value === "string") value = JSON.stringify(value);
			output.push(`${key}: ${value}`);
		};
		if (this.type) add("type");
		add("to");
		add("data");
		add("nonce");
		add("gasLimit");
		add("value");
		if (this.chainId != null) add("chainId");
		if (this.signature) {
			add("from");
			output.push(`signature: ${this.signature.toString()}`);
		}
		const auths = this.authorizationList;
		if (auths) {
			const outputAuths = [];
			for (const auth of auths) {
				const o = [];
				o.push(`address: ${JSON.stringify(auth.address)}`);
				if (auth.nonce != null) o.push(`nonce: ${auth.nonce}`);
				if (auth.chainId != null) o.push(`chainId: ${auth.chainId}`);
				if (auth.signature) o.push(`signature: ${auth.signature.toString()}`);
				outputAuths.push(`Authorization { ${o.join(", ")} }`);
			}
			output.push(`authorizations: [ ${outputAuths.join(", ")} ]`);
		}
		return `Transaction { ${output.join(", ")} }`;
	}
	/**
	*  Create a **Transaction** from a serialized transaction or a
	*  Transaction-like object.
	*/
	static from(tx) {
		if (tx == null) return new Transaction();
		if (typeof tx === "string") {
			const payload = getBytes(tx);
			if (payload[0] >= 127) return Transaction.from(_parseLegacy(payload));
			switch (payload[0]) {
				case 1: return Transaction.from(_parseEip2930(payload));
				case 2: return Transaction.from(_parseEip1559(payload));
				case 3: return Transaction.from(_parseEip4844(payload));
				case 4: return Transaction.from(_parseEip7702(payload));
			}
			assert(false, "unsupported transaction type", "UNSUPPORTED_OPERATION", { operation: "from" });
		}
		const result = new Transaction();
		if (tx.type != null) result.type = tx.type;
		if (tx.to != null) result.to = tx.to;
		if (tx.nonce != null) result.nonce = tx.nonce;
		if (tx.gasLimit != null) result.gasLimit = tx.gasLimit;
		if (tx.gasPrice != null) result.gasPrice = tx.gasPrice;
		if (tx.maxPriorityFeePerGas != null) result.maxPriorityFeePerGas = tx.maxPriorityFeePerGas;
		if (tx.maxFeePerGas != null) result.maxFeePerGas = tx.maxFeePerGas;
		if (tx.maxFeePerBlobGas != null) result.maxFeePerBlobGas = tx.maxFeePerBlobGas;
		if (tx.data != null) result.data = tx.data;
		if (tx.value != null) result.value = tx.value;
		if (tx.chainId != null) result.chainId = tx.chainId;
		if (tx.signature != null) result.signature = Signature.from(tx.signature);
		if (tx.accessList != null) result.accessList = tx.accessList;
		if (tx.authorizationList != null) result.authorizationList = tx.authorizationList;
		if (tx.blobVersionedHashes != null) result.blobVersionedHashes = tx.blobVersionedHashes;
		if (tx.kzg != null) result.kzg = tx.kzg;
		if (tx.blobWrapperVersion != null) result.blobWrapperVersion = tx.blobWrapperVersion;
		if (tx.blobs != null) result.blobs = tx.blobs;
		if (tx.hash != null) {
			assertArgument(result.isSigned(), "unsigned transaction cannot define '.hash'", "tx", tx);
			assertArgument(result.hash === tx.hash, "hash mismatch", "tx", tx);
		}
		if (tx.from != null) {
			assertArgument(result.isSigned(), "unsigned transaction cannot define '.from'", "tx", tx);
			assertArgument(result.from.toLowerCase() === (tx.from || "").toLowerCase(), "from mismatch", "tx", tx);
		}
		return result;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/hash/authorization.js
/**
*  Computes the [[link-eip-7702]] authorization digest to sign.
*/
function hashAuthorization(auth) {
	assertArgument(typeof auth.address === "string", "invalid address for hashAuthorization", "auth.address", auth);
	return keccak256(concat(["0x05", encodeRlp([
		auth.chainId != null ? toBeArray(auth.chainId) : "0x",
		getAddress(auth.address),
		auth.nonce != null ? toBeArray(auth.nonce) : "0x"
	])]));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/hash/id.js
/**
*  A simple hashing function which operates on UTF-8 strings to
*  compute an 32-byte identifier.
*
*  This simply computes the [UTF-8 bytes](toUtf8Bytes) and computes
*  the [[keccak256]].
*
*  @example:
*    id("hello world")
*    //_result:
*/
function id(value) {
	return keccak256(toUtf8Bytes(value));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/hash/message.js
/**
*  Computes the [[link-eip-191]] personal-sign message digest to sign.
*
*  This prefixes the message with [[MessagePrefix]] and the decimal length
*  of %%message%% and computes the [[keccak256]] digest.
*
*  If %%message%% is a string, it is converted to its UTF-8 bytes
*  first. To compute the digest of a [[DataHexString]], it must be converted
*  to [bytes](getBytes).
*
*  @example:
*    hashMessage("Hello World")
*    //_result:
*
*    // Hashes the SIX (6) string characters, i.e.
*    // [ "0", "x", "4", "2", "4", "3" ]
*    hashMessage("0x4243")
*    //_result:
*
*    // Hashes the TWO (2) bytes [ 0x42, 0x43 ]...
*    hashMessage(getBytes("0x4243"))
*    //_result:
*
*    // ...which is equal to using data
*    hashMessage(new Uint8Array([ 0x42, 0x43 ]))
*    //_result:
*
*/
function hashMessage(message) {
	if (typeof message === "string") message = toUtf8Bytes(message);
	return keccak256(concat([
		toUtf8Bytes(MessagePrefix),
		toUtf8Bytes(String(message.length)),
		message
	]));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/hash/solidity.js
const regexBytes = /* @__PURE__ */ new RegExp("^bytes([0-9]+)$");
const regexNumber = /* @__PURE__ */ new RegExp("^(u?int)([0-9]*)$");
const regexArray = /* @__PURE__ */ new RegExp("^(.*)\\[([0-9]*)\\]$");
function _pack(type, value, isArray) {
	switch (type) {
		case "address":
			if (isArray) return getBytes(zeroPadValue(value, 32));
			return getBytes(getAddress(value));
		case "string": return toUtf8Bytes(value);
		case "bytes": return getBytes(value);
		case "bool":
			value = !!value ? "0x01" : "0x00";
			if (isArray) return getBytes(zeroPadValue(value, 32));
			return getBytes(value);
	}
	let match = type.match(regexNumber);
	if (match) {
		let signed = match[1] === "int";
		let size = parseInt(match[2] || "256");
		assertArgument((!match[2] || match[2] === String(size)) && size % 8 === 0 && size !== 0 && size <= 256, "invalid number type", "type", type);
		if (isArray) size = 256;
		if (signed) value = toTwos(value, size);
		return getBytes(zeroPadValue(toBeArray(value), size / 8));
	}
	match = type.match(regexBytes);
	if (match) {
		const size = parseInt(match[1]);
		assertArgument(String(size) === match[1] && size !== 0 && size <= 32, "invalid bytes type", "type", type);
		assertArgument(dataLength(value) === size, `invalid value for ${type}`, "value", value);
		if (isArray) return getBytes(zeroPadBytes(value, 32));
		return value;
	}
	match = type.match(regexArray);
	if (match && Array.isArray(value)) {
		const baseType = match[1];
		assertArgument(parseInt(match[2] || String(value.length)) === value.length, `invalid array length for ${type}`, "value", value);
		const result = [];
		value.forEach(function(value) {
			result.push(_pack(baseType, value, true));
		});
		return getBytes(concat(result));
	}
	assertArgument(false, "invalid type", "type", type);
}
/**
*   Computes the [[link-solc-packed]] representation of %%values%%
*   respectively to their %%types%%.
*
*   @example:
*       addr = "0x8ba1f109551bd432803012645ac136ddd64dba72"
*       solidityPacked([ "address", "uint" ], [ addr, 45 ]);
*       //_result:
*/
function solidityPacked(types, values) {
	assertArgument(types.length === values.length, "wrong number of values; expected ${ types.length }", "values", values);
	const tight = [];
	types.forEach(function(type, index) {
		tight.push(_pack(type, values[index]));
	});
	return hexlify(concat(tight));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/hash/typed-data.js
const padding = /* @__PURE__ */ new Uint8Array(32);
padding.fill(0);
const BN__1 = BigInt(-1);
const BN_0 = BigInt(0);
const BN_1 = BigInt(1);
const BN_MAX_UINT256 = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
function hexPadRight(value) {
	const bytes = getBytes(value);
	const padOffset = bytes.length % 32;
	if (padOffset) return concat([bytes, padding.slice(padOffset)]);
	return hexlify(bytes);
}
const hexTrue = toBeHex(BN_1, 32);
const hexFalse = toBeHex(BN_0, 32);
const domainFieldTypes = {
	name: "string",
	version: "string",
	chainId: "uint256",
	verifyingContract: "address",
	salt: "bytes32"
};
const domainFieldNames = [
	"name",
	"version",
	"chainId",
	"verifyingContract",
	"salt"
];
function checkString(key) {
	return function(value) {
		assertArgument(typeof value === "string", `invalid domain value for ${JSON.stringify(key)}`, `domain.${key}`, value);
		return value;
	};
}
const domainChecks = {
	name: checkString("name"),
	version: checkString("version"),
	chainId: function(_value) {
		const value = getBigInt(_value, "domain.chainId");
		assertArgument(value >= 0, "invalid chain ID", "domain.chainId", _value);
		if (Number.isSafeInteger(value)) return Number(value);
		return toQuantity(value);
	},
	verifyingContract: function(value) {
		try {
			return getAddress(value).toLowerCase();
		} catch (error) {}
		assertArgument(false, `invalid domain value "verifyingContract"`, "domain.verifyingContract", value);
	},
	salt: function(value) {
		const bytes = getBytes(value, "domain.salt");
		assertArgument(bytes.length === 32, `invalid domain value "salt"`, "domain.salt", value);
		return hexlify(bytes);
	}
};
function getBaseEncoder(type) {
	{
		const match = type.match(/^(u?)int(\d+)$/);
		if (match) {
			const signed = match[1] === "";
			const width = parseInt(match[2]);
			assertArgument(width % 8 === 0 && width !== 0 && width <= 256 && match[2] === String(width), "invalid numeric width", "type", type);
			const boundsUpper = mask(BN_MAX_UINT256, signed ? width - 1 : width);
			const boundsLower = signed ? (boundsUpper + BN_1) * BN__1 : BN_0;
			return function(_value) {
				const value = getBigInt(_value, "value");
				assertArgument(value >= boundsLower && value <= boundsUpper, `value out-of-bounds for ${type}`, "value", value);
				return toBeHex(signed ? toTwos(value, 256) : value, 32);
			};
		}
	}
	{
		const match = type.match(/^bytes(\d+)$/);
		if (match) {
			const width = parseInt(match[1]);
			assertArgument(width !== 0 && width <= 32 && match[1] === String(width), "invalid bytes width", "type", type);
			return function(value) {
				assertArgument(getBytes(value).length === width, `invalid length for ${type}`, "value", value);
				return hexPadRight(value);
			};
		}
	}
	switch (type) {
		case "address": return function(value) {
			return zeroPadValue(getAddress(value), 32);
		};
		case "bool": return function(value) {
			return !value ? hexFalse : hexTrue;
		};
		case "bytes": return function(value) {
			return keccak256(value);
		};
		case "string": return function(value) {
			return id(value);
		};
	}
	return null;
}
function encodeType(name, fields) {
	return `${name}(${fields.map(({ name, type }) => type + " " + name).join(",")})`;
}
function splitArray(type) {
	const match = type.match(/^([^\x5b]*)((\x5b\d*\x5d)*)(\x5b(\d*)\x5d)$/);
	if (match) return {
		base: match[1],
		index: match[2] + match[4],
		array: {
			base: match[1],
			prefix: match[1] + match[2],
			count: match[5] ? parseInt(match[5]) : -1
		}
	};
	return { base: type };
}
/**
*  A **TypedDataEncode** prepares and encodes [[link-eip-712]] payloads
*  for signed typed data.
*
*  This is useful for those that wish to compute various components of a
*  typed data hash, primary types, or sub-components, but generally the
*  higher level [[Signer-signTypedData]] is more useful.
*/
var TypedDataEncoder = class TypedDataEncoder {
	/**
	*  The primary type for the structured [[types]].
	*
	*  This is derived automatically from the [[types]], since no
	*  recursion is possible, once the DAG for the types is consturcted
	*  internally, the primary type must be the only remaining type with
	*  no parent nodes.
	*/
	primaryType;
	#types;
	/**
	*  The types.
	*/
	get types() {
		return JSON.parse(this.#types);
	}
	#fullTypes;
	#encoderCache;
	/**
	*  Create a new **TypedDataEncoder** for %%types%%.
	*
	*  This performs all necessary checking that types are valid and
	*  do not violate the [[link-eip-712]] structural constraints as
	*  well as computes the [[primaryType]].
	*/
	constructor(_types) {
		this.#fullTypes = /* @__PURE__ */ new Map();
		this.#encoderCache = /* @__PURE__ */ new Map();
		const links = /* @__PURE__ */ new Map();
		const parents = /* @__PURE__ */ new Map();
		const subtypes = /* @__PURE__ */ new Map();
		const types = {};
		Object.keys(_types).forEach((type) => {
			types[type] = _types[type].map(({ name, type }) => {
				let { base, index } = splitArray(type);
				if (base === "int" && !_types["int"]) base = "int256";
				if (base === "uint" && !_types["uint"]) base = "uint256";
				return {
					name,
					type: base + (index || "")
				};
			});
			links.set(type, /* @__PURE__ */ new Set());
			parents.set(type, []);
			subtypes.set(type, /* @__PURE__ */ new Set());
		});
		this.#types = JSON.stringify(types);
		for (const name in types) {
			const uniqueNames = /* @__PURE__ */ new Set();
			for (const field of types[name]) {
				assertArgument(!uniqueNames.has(field.name), `duplicate variable name ${JSON.stringify(field.name)} in ${JSON.stringify(name)}`, "types", _types);
				uniqueNames.add(field.name);
				const baseType = splitArray(field.type).base;
				assertArgument(baseType !== name, `circular type reference to ${JSON.stringify(baseType)}`, "types", _types);
				if (getBaseEncoder(baseType)) continue;
				assertArgument(parents.has(baseType), `unknown type ${JSON.stringify(baseType)}`, "types", _types);
				parents.get(baseType).push(name);
				links.get(name).add(baseType);
			}
		}
		const primaryTypes = Array.from(parents.keys()).filter((n) => parents.get(n).length === 0);
		assertArgument(primaryTypes.length !== 0, "missing primary type", "types", _types);
		assertArgument(primaryTypes.length === 1, `ambiguous primary types or unused types: ${primaryTypes.map((t) => JSON.stringify(t)).join(", ")}`, "types", _types);
		defineProperties(this, { primaryType: primaryTypes[0] });
		function checkCircular(type, found) {
			assertArgument(!found.has(type), `circular type reference to ${JSON.stringify(type)}`, "types", _types);
			found.add(type);
			for (const child of links.get(type)) {
				if (!parents.has(child)) continue;
				checkCircular(child, found);
				for (const subtype of found) subtypes.get(subtype).add(child);
			}
			found.delete(type);
		}
		checkCircular(this.primaryType, /* @__PURE__ */ new Set());
		for (const [name, set] of subtypes) {
			const st = Array.from(set);
			st.sort();
			this.#fullTypes.set(name, encodeType(name, types[name]) + st.map((t) => encodeType(t, types[t])).join(""));
		}
	}
	/**
	*  Returnthe encoder for the specific %%type%%.
	*/
	getEncoder(type) {
		let encoder = this.#encoderCache.get(type);
		if (!encoder) {
			encoder = this.#getEncoder(type);
			this.#encoderCache.set(type, encoder);
		}
		return encoder;
	}
	#getEncoder(type) {
		{
			const encoder = getBaseEncoder(type);
			if (encoder) return encoder;
		}
		const array = splitArray(type).array;
		if (array) {
			const subtype = array.prefix;
			const subEncoder = this.getEncoder(subtype);
			return (value) => {
				assertArgument(array.count === -1 || array.count === value.length, `array length mismatch; expected length ${array.count}`, "value", value);
				let result = value.map(subEncoder);
				if (this.#fullTypes.has(subtype)) result = result.map(keccak256);
				return keccak256(concat(result));
			};
		}
		const fields = this.types[type];
		if (fields) {
			const encodedType = id(this.#fullTypes.get(type));
			return (value) => {
				const values = fields.map(({ name, type }) => {
					const result = this.getEncoder(type)(value[name]);
					if (this.#fullTypes.has(type)) return keccak256(result);
					return result;
				});
				values.unshift(encodedType);
				return concat(values);
			};
		}
		assertArgument(false, `unknown type: ${type}`, "type", type);
	}
	/**
	*  Return the full type for %%name%%.
	*/
	encodeType(name) {
		const result = this.#fullTypes.get(name);
		assertArgument(result, `unknown type: ${JSON.stringify(name)}`, "name", name);
		return result;
	}
	/**
	*  Return the encoded %%value%% for the %%type%%.
	*/
	encodeData(type, value) {
		return this.getEncoder(type)(value);
	}
	/**
	*  Returns the hash of %%value%% for the type of %%name%%.
	*/
	hashStruct(name, value) {
		return keccak256(this.encodeData(name, value));
	}
	/**
	*  Return the fulled encoded %%value%% for the [[types]].
	*/
	encode(value) {
		return this.encodeData(this.primaryType, value);
	}
	/**
	*  Return the hash of the fully encoded %%value%% for the [[types]].
	*/
	hash(value) {
		return this.hashStruct(this.primaryType, value);
	}
	/**
	*  @_ignore:
	*/
	_visit(type, value, callback) {
		if (getBaseEncoder(type)) return callback(type, value);
		const array = splitArray(type).array;
		if (array) {
			assertArgument(array.count === -1 || array.count === value.length, `array length mismatch; expected length ${array.count}`, "value", value);
			return value.map((v) => this._visit(array.prefix, v, callback));
		}
		const fields = this.types[type];
		if (fields) return fields.reduce((accum, { name, type }) => {
			accum[name] = this._visit(type, value[name], callback);
			return accum;
		}, {});
		assertArgument(false, `unknown type: ${type}`, "type", type);
	}
	/**
	*  Call %%calback%% for each value in %%value%%, passing the type and
	*  component within %%value%%.
	*
	*  This is useful for replacing addresses or other transformation that
	*  may be desired on each component, based on its type.
	*/
	visit(value, callback) {
		return this._visit(this.primaryType, value, callback);
	}
	/**
	*  Create a new **TypedDataEncoder** for %%types%%.
	*/
	static from(types) {
		return new TypedDataEncoder(types);
	}
	/**
	*  Return the primary type for %%types%%.
	*/
	static getPrimaryType(types) {
		return TypedDataEncoder.from(types).primaryType;
	}
	/**
	*  Return the hashed struct for %%value%% using %%types%% and %%name%%.
	*/
	static hashStruct(name, types, value) {
		return TypedDataEncoder.from(types).hashStruct(name, value);
	}
	/**
	*  Return the domain hash for %%domain%%.
	*/
	static hashDomain(domain) {
		const domainFields = [];
		for (const name in domain) {
			if (domain[name] == null) continue;
			const type = domainFieldTypes[name];
			assertArgument(type, `invalid typed-data domain key: ${JSON.stringify(name)}`, "domain", domain);
			domainFields.push({
				name,
				type
			});
		}
		domainFields.sort((a, b) => {
			return domainFieldNames.indexOf(a.name) - domainFieldNames.indexOf(b.name);
		});
		return TypedDataEncoder.hashStruct("EIP712Domain", { EIP712Domain: domainFields }, domain);
	}
	/**
	*  Return the fully encoded [[link-eip-712]] %%value%% for %%types%% with %%domain%%.
	*/
	static encode(domain, types, value) {
		return concat([
			"0x1901",
			TypedDataEncoder.hashDomain(domain),
			TypedDataEncoder.from(types).hash(value)
		]);
	}
	/**
	*  Return the hash of the fully encoded [[link-eip-712]] %%value%% for %%types%% with %%domain%%.
	*/
	static hash(domain, types, value) {
		return keccak256(TypedDataEncoder.encode(domain, types, value));
	}
	/**
	* Resolves to the value from resolving all addresses in %%value%% for
	* %%types%% and the %%domain%%.
	*/
	static async resolveNames(domain, types, value, resolveName) {
		domain = Object.assign({}, domain);
		for (const key in domain) if (domain[key] == null) delete domain[key];
		const ensCache = {};
		if (domain.verifyingContract && !isHexString(domain.verifyingContract, 20)) ensCache[domain.verifyingContract] = "0x";
		const encoder = TypedDataEncoder.from(types);
		encoder.visit(value, (type, value) => {
			if (type === "address" && !isHexString(value, 20)) ensCache[value] = "0x";
			return value;
		});
		for (const name in ensCache) ensCache[name] = await resolveName(name);
		if (domain.verifyingContract && ensCache[domain.verifyingContract]) domain.verifyingContract = ensCache[domain.verifyingContract];
		value = encoder.visit(value, (type, value) => {
			if (type === "address" && ensCache[value]) return ensCache[value];
			return value;
		});
		return {
			domain,
			value
		};
	}
	/**
	*  Returns the JSON-encoded payload expected by nodes which implement
	*  the JSON-RPC [[link-eip-712]] method.
	*/
	static getPayload(domain, types, value) {
		TypedDataEncoder.hashDomain(domain);
		const domainValues = {};
		const domainTypes = [];
		domainFieldNames.forEach((name) => {
			const value = domain[name];
			if (value == null) return;
			domainValues[name] = domainChecks[name](value);
			domainTypes.push({
				name,
				type: domainFieldTypes[name]
			});
		});
		const encoder = TypedDataEncoder.from(types);
		types = encoder.types;
		const typesWithDomain = Object.assign({}, types);
		assertArgument(typesWithDomain.EIP712Domain == null, "types must not contain EIP712Domain type", "types.EIP712Domain", types);
		typesWithDomain.EIP712Domain = domainTypes;
		encoder.encode(value);
		return {
			types: typesWithDomain,
			domain: domainValues,
			primaryType: encoder.primaryType,
			message: encoder.visit(value, (type, value) => {
				if (type.match(/^bytes(\d*)/)) return hexlify(getBytes(value));
				if (type.match(/^u?int/)) return getBigInt(value).toString();
				switch (type) {
					case "address": return value.toLowerCase();
					case "bool": return !!value;
					case "string":
						assertArgument(typeof value === "string", "invalid string", "value", value);
						return value;
				}
				assertArgument(false, "unsupported type", "type", type);
			})
		};
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/fragments.js
/**
*  A fragment is a single item from an ABI, which may represent any of:
*
*  - [Functions](FunctionFragment)
*  - [Events](EventFragment)
*  - [Constructors](ConstructorFragment)
*  - Custom [Errors](ErrorFragment)
*  - [Fallback or Receive](FallbackFragment) functions
*
*  @_subsection api/abi/abi-coder:Fragments  [about-fragments]
*/
function setify(items) {
	const result = /* @__PURE__ */ new Set();
	items.forEach((k) => result.add(k));
	return Object.freeze(result);
}
const KwVisibDeploy = setify("external public payable override".split(" "));
const _kwVisib = "constant external internal payable private public pure view override";
const KwVisib = setify(_kwVisib.split(" "));
const _kwTypes = "constructor error event fallback function receive struct";
const KwTypes = setify(_kwTypes.split(" "));
const _kwModifiers = "calldata memory storage payable indexed";
const KwModifiers = setify(_kwModifiers.split(" "));
const Keywords = setify([
	_kwTypes,
	_kwModifiers,
	"tuple returns",
	_kwVisib
].join(" ").split(" "));
const SimpleTokens = {
	"(": "OPEN_PAREN",
	")": "CLOSE_PAREN",
	"[": "OPEN_BRACKET",
	"]": "CLOSE_BRACKET",
	",": "COMMA",
	"@": "AT"
};
const regexWhitespacePrefix = /* @__PURE__ */ new RegExp("^(\\s*)");
const regexNumberPrefix = /* @__PURE__ */ new RegExp("^([0-9]+)");
const regexIdPrefix = /* @__PURE__ */ new RegExp("^([a-zA-Z$_][a-zA-Z0-9$_]*)");
const regexId = /* @__PURE__ */ new RegExp("^([a-zA-Z$_][a-zA-Z0-9$_]*)$");
const regexType = /* @__PURE__ */ new RegExp("^(address|bool|bytes([0-9]*)|string|u?int([0-9]*))$");
var TokenString = class TokenString {
	#offset;
	#tokens;
	get offset() {
		return this.#offset;
	}
	get length() {
		return this.#tokens.length - this.#offset;
	}
	constructor(tokens) {
		this.#offset = 0;
		this.#tokens = tokens.slice();
	}
	clone() {
		return new TokenString(this.#tokens);
	}
	reset() {
		this.#offset = 0;
	}
	#subTokenString(from = 0, to = 0) {
		return new TokenString(this.#tokens.slice(from, to).map((t) => {
			return Object.freeze(Object.assign({}, t, {
				match: t.match - from,
				linkBack: t.linkBack - from,
				linkNext: t.linkNext - from
			}));
		}));
	}
	popKeyword(allowed) {
		const top = this.peek();
		if (top.type !== "KEYWORD" || !allowed.has(top.text)) throw new Error(`expected keyword ${top.text}`);
		return this.pop().text;
	}
	popType(type) {
		if (this.peek().type !== type) {
			const top = this.peek();
			throw new Error(`expected ${type}; got ${top.type} ${JSON.stringify(top.text)}`);
		}
		return this.pop().text;
	}
	popParen() {
		const top = this.peek();
		if (top.type !== "OPEN_PAREN") throw new Error("bad start");
		const result = this.#subTokenString(this.#offset + 1, top.match + 1);
		this.#offset = top.match + 1;
		return result;
	}
	popParams() {
		const top = this.peek();
		if (top.type !== "OPEN_PAREN") throw new Error("bad start");
		const result = [];
		while (this.#offset < top.match - 1) {
			const link = this.peek().linkNext;
			result.push(this.#subTokenString(this.#offset + 1, link));
			this.#offset = link;
		}
		this.#offset = top.match + 1;
		return result;
	}
	peek() {
		if (this.#offset >= this.#tokens.length) throw new Error("out-of-bounds");
		return this.#tokens[this.#offset];
	}
	peekKeyword(allowed) {
		const top = this.peekType("KEYWORD");
		return top != null && allowed.has(top) ? top : null;
	}
	peekType(type) {
		if (this.length === 0) return null;
		const top = this.peek();
		return top.type === type ? top.text : null;
	}
	pop() {
		const result = this.peek();
		this.#offset++;
		return result;
	}
	toString() {
		const tokens = [];
		for (let i = this.#offset; i < this.#tokens.length; i++) {
			const token = this.#tokens[i];
			tokens.push(`${token.type}:${token.text}`);
		}
		return `<TokenString ${tokens.join(" ")}>`;
	}
};
function lex(text) {
	const tokens = [];
	const throwError = (message) => {
		const token = offset < text.length ? JSON.stringify(text[offset]) : "$EOI";
		throw new Error(`invalid token ${token} at ${offset}: ${message}`);
	};
	let brackets = [];
	let commas = [];
	let offset = 0;
	while (offset < text.length) {
		let cur = text.substring(offset);
		let match = cur.match(regexWhitespacePrefix);
		if (match) {
			offset += match[1].length;
			cur = text.substring(offset);
		}
		const token = {
			depth: brackets.length,
			linkBack: -1,
			linkNext: -1,
			match: -1,
			type: "",
			text: "",
			offset,
			value: -1
		};
		tokens.push(token);
		let type = SimpleTokens[cur[0]] || "";
		if (type) {
			token.type = type;
			token.text = cur[0];
			offset++;
			if (type === "OPEN_PAREN") {
				brackets.push(tokens.length - 1);
				commas.push(tokens.length - 1);
			} else if (type == "CLOSE_PAREN") {
				if (brackets.length === 0) throwError("no matching open bracket");
				token.match = brackets.pop();
				tokens[token.match].match = tokens.length - 1;
				token.depth--;
				token.linkBack = commas.pop();
				tokens[token.linkBack].linkNext = tokens.length - 1;
			} else if (type === "COMMA") {
				token.linkBack = commas.pop();
				tokens[token.linkBack].linkNext = tokens.length - 1;
				commas.push(tokens.length - 1);
			} else if (type === "OPEN_BRACKET") token.type = "BRACKET";
			else if (type === "CLOSE_BRACKET") {
				let suffix = tokens.pop().text;
				if (tokens.length > 0 && tokens[tokens.length - 1].type === "NUMBER") {
					const value = tokens.pop().text;
					suffix = value + suffix;
					tokens[tokens.length - 1].value = getNumber(value);
				}
				if (tokens.length === 0 || tokens[tokens.length - 1].type !== "BRACKET") throw new Error("missing opening bracket");
				tokens[tokens.length - 1].text += suffix;
			}
			continue;
		}
		match = cur.match(regexIdPrefix);
		if (match) {
			token.text = match[1];
			offset += token.text.length;
			if (Keywords.has(token.text)) {
				token.type = "KEYWORD";
				continue;
			}
			if (token.text.match(regexType)) {
				token.type = "TYPE";
				continue;
			}
			token.type = "ID";
			continue;
		}
		match = cur.match(regexNumberPrefix);
		if (match) {
			token.text = match[1];
			token.type = "NUMBER";
			offset += token.text.length;
			continue;
		}
		throw new Error(`unexpected token ${JSON.stringify(cur[0])} at position ${offset}`);
	}
	return new TokenString(tokens.map((t) => Object.freeze(t)));
}
function allowSingle(set, allowed) {
	let included = [];
	for (const key in allowed.keys()) if (set.has(key)) included.push(key);
	if (included.length > 1) throw new Error(`conflicting types: ${included.join(", ")}`);
}
function consumeName(type, tokens) {
	if (tokens.peekKeyword(KwTypes)) {
		const keyword = tokens.pop().text;
		if (keyword !== type) throw new Error(`expected ${type}, got ${keyword}`);
	}
	return tokens.popType("ID");
}
function consumeKeywords(tokens, allowed) {
	const keywords = /* @__PURE__ */ new Set();
	while (true) {
		const keyword = tokens.peekType("KEYWORD");
		if (keyword == null || allowed && !allowed.has(keyword)) break;
		tokens.pop();
		if (keywords.has(keyword)) throw new Error(`duplicate keywords: ${JSON.stringify(keyword)}`);
		keywords.add(keyword);
	}
	return Object.freeze(keywords);
}
function consumeMutability(tokens) {
	let modifiers = consumeKeywords(tokens, KwVisib);
	allowSingle(modifiers, setify("constant payable nonpayable".split(" ")));
	allowSingle(modifiers, setify("pure view payable nonpayable".split(" ")));
	if (modifiers.has("view")) return "view";
	if (modifiers.has("pure")) return "pure";
	if (modifiers.has("payable")) return "payable";
	if (modifiers.has("nonpayable")) return "nonpayable";
	if (modifiers.has("constant")) return "view";
	return "nonpayable";
}
function consumeParams(tokens, allowIndexed) {
	return tokens.popParams().map((t) => ParamType.from(t, allowIndexed));
}
function consumeGas(tokens) {
	if (tokens.peekType("AT")) {
		tokens.pop();
		if (tokens.peekType("NUMBER")) return getBigInt(tokens.pop().text);
		throw new Error("invalid gas");
	}
	return null;
}
function consumeEoi(tokens) {
	if (tokens.length) throw new Error(`unexpected tokens at offset ${tokens.offset}: ${tokens.toString()}`);
}
const regexArrayType = /* @__PURE__ */ new RegExp(/^(.*)\[([0-9]*)\]$/);
function verifyBasicType(type) {
	const match = type.match(regexType);
	assertArgument(match, "invalid type", "type", type);
	if (type === "uint") return "uint256";
	if (type === "int") return "int256";
	if (match[2]) {
		const length = parseInt(match[2]);
		assertArgument(length !== 0 && length <= 32, "invalid bytes length", "type", type);
	} else if (match[3]) {
		const size = parseInt(match[3]);
		assertArgument(size !== 0 && size <= 256 && size % 8 === 0, "invalid numeric width", "type", type);
	}
	return type;
}
const _guard$2 = {};
const internal = Symbol.for("_ethers_internal");
const ParamTypeInternal = "_ParamTypeInternal";
const ErrorFragmentInternal = "_ErrorInternal";
const EventFragmentInternal = "_EventInternal";
const ConstructorFragmentInternal = "_ConstructorInternal";
const FallbackFragmentInternal = "_FallbackInternal";
const FunctionFragmentInternal = "_FunctionInternal";
const StructFragmentInternal = "_StructInternal";
/**
*  Each input and output of a [[Fragment]] is an Array of **ParamType**.
*/
var ParamType = class ParamType {
	/**
	*  The local name of the parameter (or ``""`` if unbound)
	*/
	name;
	/**
	*  The fully qualified type (e.g. ``"address"``, ``"tuple(address)"``,
	*  ``"uint256[3][]"``)
	*/
	type;
	/**
	*  The base type (e.g. ``"address"``, ``"tuple"``, ``"array"``)
	*/
	baseType;
	/**
	*  True if the parameters is indexed.
	*
	*  For non-indexable types this is ``null``.
	*/
	indexed;
	/**
	*  The components for the tuple.
	*
	*  For non-tuple types this is ``null``.
	*/
	components;
	/**
	*  The array length, or ``-1`` for dynamic-lengthed arrays.
	*
	*  For non-array types this is ``null``.
	*/
	arrayLength;
	/**
	*  The type of each child in the array.
	*
	*  For non-array types this is ``null``.
	*/
	arrayChildren;
	/**
	*  @private
	*/
	constructor(guard, name, type, baseType, indexed, components, arrayLength, arrayChildren) {
		assertPrivate(guard, _guard$2, "ParamType");
		Object.defineProperty(this, internal, { value: ParamTypeInternal });
		if (components) components = Object.freeze(components.slice());
		if (baseType === "array") {
			if (arrayLength == null || arrayChildren == null) throw new Error("");
		} else if (arrayLength != null || arrayChildren != null) throw new Error("");
		if (baseType === "tuple") {
			if (components == null) throw new Error("");
		} else if (components != null) throw new Error("");
		defineProperties(this, {
			name,
			type,
			baseType,
			indexed,
			components,
			arrayLength,
			arrayChildren
		});
	}
	/**
	*  Return a string representation of this type.
	*
	*  For example,
	*
	*  ``sighash" => "(uint256,address)"``
	*
	*  ``"minimal" => "tuple(uint256,address) indexed"``
	*
	*  ``"full" => "tuple(uint256 foo, address bar) indexed baz"``
	*/
	format(format) {
		if (format == null) format = "sighash";
		if (format === "json") {
			const name = this.name || "";
			if (this.isArray()) {
				const result = JSON.parse(this.arrayChildren.format("json"));
				result.name = name;
				result.type += `[${this.arrayLength < 0 ? "" : String(this.arrayLength)}]`;
				return JSON.stringify(result);
			}
			const result = {
				type: this.baseType === "tuple" ? "tuple" : this.type,
				name
			};
			if (typeof this.indexed === "boolean") result.indexed = this.indexed;
			if (this.isTuple()) result.components = this.components.map((c) => JSON.parse(c.format(format)));
			return JSON.stringify(result);
		}
		let result = "";
		if (this.isArray()) {
			result += this.arrayChildren.format(format);
			result += `[${this.arrayLength < 0 ? "" : String(this.arrayLength)}]`;
		} else if (this.isTuple()) result += "(" + this.components.map((comp) => comp.format(format)).join(format === "full" ? ", " : ",") + ")";
		else result += this.type;
		if (format !== "sighash") {
			if (this.indexed === true) result += " indexed";
			if (format === "full" && this.name) result += " " + this.name;
		}
		return result;
	}
	/**
	*  Returns true if %%this%% is an Array type.
	*
	*  This provides a type gaurd ensuring that [[arrayChildren]]
	*  and [[arrayLength]] are non-null.
	*/
	isArray() {
		return this.baseType === "array";
	}
	/**
	*  Returns true if %%this%% is a Tuple type.
	*
	*  This provides a type gaurd ensuring that [[components]]
	*  is non-null.
	*/
	isTuple() {
		return this.baseType === "tuple";
	}
	/**
	*  Returns true if %%this%% is an Indexable type.
	*
	*  This provides a type gaurd ensuring that [[indexed]]
	*  is non-null.
	*/
	isIndexable() {
		return this.indexed != null;
	}
	/**
	*  Walks the **ParamType** with %%value%%, calling %%process%%
	*  on each type, destructing the %%value%% recursively.
	*/
	walk(value, process) {
		if (this.isArray()) {
			if (!Array.isArray(value)) throw new Error("invalid array value");
			if (this.arrayLength !== -1 && value.length !== this.arrayLength) throw new Error("array is wrong length");
			const _this = this;
			return value.map((v) => _this.arrayChildren.walk(v, process));
		}
		if (this.isTuple()) {
			if (!Array.isArray(value)) throw new Error("invalid tuple value");
			if (value.length !== this.components.length) throw new Error("array is wrong length");
			const _this = this;
			return value.map((v, i) => _this.components[i].walk(v, process));
		}
		return process(this.type, value);
	}
	#walkAsync(promises, value, process, setValue) {
		if (this.isArray()) {
			if (!Array.isArray(value)) throw new Error("invalid array value");
			if (this.arrayLength !== -1 && value.length !== this.arrayLength) throw new Error("array is wrong length");
			const childType = this.arrayChildren;
			const result = value.slice();
			result.forEach((value, index) => {
				childType.#walkAsync(promises, value, process, (value) => {
					result[index] = value;
				});
			});
			setValue(result);
			return;
		}
		if (this.isTuple()) {
			const components = this.components;
			let result;
			if (Array.isArray(value)) result = value.slice();
			else {
				if (value == null || typeof value !== "object") throw new Error("invalid tuple value");
				result = components.map((param) => {
					if (!param.name) throw new Error("cannot use object value with unnamed components");
					if (!(param.name in value)) throw new Error(`missing value for component ${param.name}`);
					return value[param.name];
				});
			}
			if (result.length !== this.components.length) throw new Error("array is wrong length");
			result.forEach((value, index) => {
				components[index].#walkAsync(promises, value, process, (value) => {
					result[index] = value;
				});
			});
			setValue(result);
			return;
		}
		const result = process(this.type, value);
		if (result.then) promises.push((async function() {
			setValue(await result);
		})());
		else setValue(result);
	}
	/**
	*  Walks the **ParamType** with %%value%%, asynchronously calling
	*  %%process%% on each type, destructing the %%value%% recursively.
	*
	*  This can be used to resolve ENS names by walking and resolving each
	*  ``"address"`` type.
	*/
	async walkAsync(value, process) {
		const promises = [];
		const result = [value];
		this.#walkAsync(promises, value, process, (value) => {
			result[0] = value;
		});
		if (promises.length) await Promise.all(promises);
		return result[0];
	}
	/**
	*  Creates a new **ParamType** for %%obj%%.
	*
	*  If %%allowIndexed%% then the ``indexed`` keyword is permitted,
	*  otherwise the ``indexed`` keyword will throw an error.
	*/
	static from(obj, allowIndexed) {
		if (ParamType.isParamType(obj)) return obj;
		if (typeof obj === "string") try {
			return ParamType.from(lex(obj), allowIndexed);
		} catch (error) {
			assertArgument(false, "invalid param type", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			let type = "", baseType = "";
			let comps = null;
			if (consumeKeywords(obj, setify(["tuple"])).has("tuple") || obj.peekType("OPEN_PAREN")) {
				baseType = "tuple";
				comps = obj.popParams().map((t) => ParamType.from(t));
				type = `tuple(${comps.map((c) => c.format()).join(",")})`;
			} else {
				type = verifyBasicType(obj.popType("TYPE"));
				baseType = type;
			}
			let arrayChildren = null;
			let arrayLength = null;
			while (obj.length && obj.peekType("BRACKET")) {
				const bracket = obj.pop();
				arrayChildren = new ParamType(_guard$2, "", type, baseType, null, comps, arrayLength, arrayChildren);
				arrayLength = bracket.value;
				type += bracket.text;
				baseType = "array";
				comps = null;
			}
			let indexed = null;
			if (consumeKeywords(obj, KwModifiers).has("indexed")) {
				if (!allowIndexed) throw new Error("");
				indexed = true;
			}
			const name = obj.peekType("ID") ? obj.pop().text : "";
			if (obj.length) throw new Error("leftover tokens");
			return new ParamType(_guard$2, name, type, baseType, indexed, comps, arrayLength, arrayChildren);
		}
		const name = obj.name;
		assertArgument(!name || typeof name === "string" && name.match(regexId), "invalid name", "obj.name", name);
		let indexed = obj.indexed;
		if (indexed != null) {
			assertArgument(allowIndexed, "parameter cannot be indexed", "obj.indexed", obj.indexed);
			indexed = !!indexed;
		}
		let type = obj.type;
		let arrayMatch = type.match(regexArrayType);
		if (arrayMatch) {
			const arrayLength = parseInt(arrayMatch[2] || "-1");
			const arrayChildren = ParamType.from({
				type: arrayMatch[1],
				components: obj.components
			});
			return new ParamType(_guard$2, name || "", type, "array", indexed, null, arrayLength, arrayChildren);
		}
		if (type === "tuple" || type.startsWith("tuple(") || type.startsWith("(")) {
			const comps = obj.components != null ? obj.components.map((c) => ParamType.from(c)) : null;
			return new ParamType(_guard$2, name || "", type, "tuple", indexed, comps, null, null);
		}
		type = verifyBasicType(obj.type);
		return new ParamType(_guard$2, name || "", type, type, indexed, null, null, null);
	}
	/**
	*  Returns true if %%value%% is a **ParamType**.
	*/
	static isParamType(value) {
		return value && value[internal] === ParamTypeInternal;
	}
};
/**
*  An abstract class to represent An individual fragment from a parse ABI.
*/
var Fragment = class Fragment {
	/**
	*  The type of the fragment.
	*/
	type;
	/**
	*  The inputs for the fragment.
	*/
	inputs;
	/**
	*  @private
	*/
	constructor(guard, type, inputs) {
		assertPrivate(guard, _guard$2, "Fragment");
		inputs = Object.freeze(inputs.slice());
		defineProperties(this, {
			type,
			inputs
		});
	}
	/**
	*  Creates a new **Fragment** for %%obj%%, wich can be any supported
	*  ABI frgament type.
	*/
	static from(obj) {
		if (typeof obj === "string") {
			try {
				Fragment.from(JSON.parse(obj));
			} catch (e) {}
			return Fragment.from(lex(obj));
		}
		if (obj instanceof TokenString) switch (obj.peekKeyword(KwTypes)) {
			case "constructor": return ConstructorFragment.from(obj);
			case "error": return ErrorFragment.from(obj);
			case "event": return EventFragment.from(obj);
			case "fallback":
			case "receive": return FallbackFragment.from(obj);
			case "function": return FunctionFragment.from(obj);
			case "struct": return StructFragment.from(obj);
		}
		else if (typeof obj === "object") {
			switch (obj.type) {
				case "constructor": return ConstructorFragment.from(obj);
				case "error": return ErrorFragment.from(obj);
				case "event": return EventFragment.from(obj);
				case "fallback":
				case "receive": return FallbackFragment.from(obj);
				case "function": return FunctionFragment.from(obj);
				case "struct": return StructFragment.from(obj);
			}
			assert(false, `unsupported type: ${obj.type}`, "UNSUPPORTED_OPERATION", { operation: "Fragment.from" });
		}
		assertArgument(false, "unsupported frgament object", "obj", obj);
	}
	/**
	*  Returns true if %%value%% is a [[ConstructorFragment]].
	*/
	static isConstructor(value) {
		return ConstructorFragment.isFragment(value);
	}
	/**
	*  Returns true if %%value%% is an [[ErrorFragment]].
	*/
	static isError(value) {
		return ErrorFragment.isFragment(value);
	}
	/**
	*  Returns true if %%value%% is an [[EventFragment]].
	*/
	static isEvent(value) {
		return EventFragment.isFragment(value);
	}
	/**
	*  Returns true if %%value%% is a [[FunctionFragment]].
	*/
	static isFunction(value) {
		return FunctionFragment.isFragment(value);
	}
	/**
	*  Returns true if %%value%% is a [[StructFragment]].
	*/
	static isStruct(value) {
		return StructFragment.isFragment(value);
	}
};
/**
*  An abstract class to represent An individual fragment
*  which has a name from a parse ABI.
*/
var NamedFragment = class extends Fragment {
	/**
	*  The name of the fragment.
	*/
	name;
	/**
	*  @private
	*/
	constructor(guard, type, name, inputs) {
		super(guard, type, inputs);
		assertArgument(typeof name === "string" && name.match(regexId), "invalid identifier", "name", name);
		inputs = Object.freeze(inputs.slice());
		defineProperties(this, { name });
	}
};
function joinParams(format, params) {
	return "(" + params.map((p) => p.format(format)).join(format === "full" ? ", " : ",") + ")";
}
/**
*  A Fragment which represents a //Custom Error//.
*/
var ErrorFragment = class ErrorFragment extends NamedFragment {
	/**
	*  @private
	*/
	constructor(guard, name, inputs) {
		super(guard, "error", name, inputs);
		Object.defineProperty(this, internal, { value: ErrorFragmentInternal });
	}
	/**
	*  The Custom Error selector.
	*/
	get selector() {
		return id(this.format("sighash")).substring(0, 10);
	}
	/**
	*  Returns a string representation of this fragment as %%format%%.
	*/
	format(format) {
		if (format == null) format = "sighash";
		if (format === "json") return JSON.stringify({
			type: "error",
			name: this.name,
			inputs: this.inputs.map((input) => JSON.parse(input.format(format)))
		});
		const result = [];
		if (format !== "sighash") result.push("error");
		result.push(this.name + joinParams(format, this.inputs));
		return result.join(" ");
	}
	/**
	*  Returns a new **ErrorFragment** for %%obj%%.
	*/
	static from(obj) {
		if (ErrorFragment.isFragment(obj)) return obj;
		if (typeof obj === "string") return ErrorFragment.from(lex(obj));
		else if (obj instanceof TokenString) {
			const name = consumeName("error", obj);
			const inputs = consumeParams(obj);
			consumeEoi(obj);
			return new ErrorFragment(_guard$2, name, inputs);
		}
		return new ErrorFragment(_guard$2, obj.name, obj.inputs ? obj.inputs.map(ParamType.from) : []);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is an
	*  **ErrorFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === ErrorFragmentInternal;
	}
};
/**
*  A Fragment which represents an Event.
*/
var EventFragment = class EventFragment extends NamedFragment {
	/**
	*  Whether this event is anonymous.
	*/
	anonymous;
	/**
	*  @private
	*/
	constructor(guard, name, inputs, anonymous) {
		super(guard, "event", name, inputs);
		Object.defineProperty(this, internal, { value: EventFragmentInternal });
		defineProperties(this, { anonymous });
	}
	/**
	*  The Event topic hash.
	*/
	get topicHash() {
		return id(this.format("sighash"));
	}
	/**
	*  Returns a string representation of this event as %%format%%.
	*/
	format(format) {
		if (format == null) format = "sighash";
		if (format === "json") return JSON.stringify({
			type: "event",
			anonymous: this.anonymous,
			name: this.name,
			inputs: this.inputs.map((i) => JSON.parse(i.format(format)))
		});
		const result = [];
		if (format !== "sighash") result.push("event");
		result.push(this.name + joinParams(format, this.inputs));
		if (format !== "sighash" && this.anonymous) result.push("anonymous");
		return result.join(" ");
	}
	/**
	*  Return the topic hash for an event with %%name%% and %%params%%.
	*/
	static getTopicHash(name, params) {
		params = (params || []).map((p) => ParamType.from(p));
		return new EventFragment(_guard$2, name, params, false).topicHash;
	}
	/**
	*  Returns a new **EventFragment** for %%obj%%.
	*/
	static from(obj) {
		if (EventFragment.isFragment(obj)) return obj;
		if (typeof obj === "string") try {
			return EventFragment.from(lex(obj));
		} catch (error) {
			assertArgument(false, "invalid event fragment", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			const name = consumeName("event", obj);
			const inputs = consumeParams(obj, true);
			const anonymous = !!consumeKeywords(obj, setify(["anonymous"])).has("anonymous");
			consumeEoi(obj);
			return new EventFragment(_guard$2, name, inputs, anonymous);
		}
		return new EventFragment(_guard$2, obj.name, obj.inputs ? obj.inputs.map((p) => ParamType.from(p, true)) : [], !!obj.anonymous);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is an
	*  **EventFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === EventFragmentInternal;
	}
};
/**
*  A Fragment which represents a constructor.
*/
var ConstructorFragment = class ConstructorFragment extends Fragment {
	/**
	*  Whether the constructor can receive an endowment.
	*/
	payable;
	/**
	*  The recommended gas limit for deployment or ``null``.
	*/
	gas;
	/**
	*  @private
	*/
	constructor(guard, type, inputs, payable, gas) {
		super(guard, type, inputs);
		Object.defineProperty(this, internal, { value: ConstructorFragmentInternal });
		defineProperties(this, {
			payable,
			gas
		});
	}
	/**
	*  Returns a string representation of this constructor as %%format%%.
	*/
	format(format) {
		assert(format != null && format !== "sighash", "cannot format a constructor for sighash", "UNSUPPORTED_OPERATION", { operation: "format(sighash)" });
		if (format === "json") return JSON.stringify({
			type: "constructor",
			stateMutability: this.payable ? "payable" : "undefined",
			payable: this.payable,
			gas: this.gas != null ? this.gas : void 0,
			inputs: this.inputs.map((i) => JSON.parse(i.format(format)))
		});
		const result = [`constructor${joinParams(format, this.inputs)}`];
		if (this.payable) result.push("payable");
		if (this.gas != null) result.push(`@${this.gas.toString()}`);
		return result.join(" ");
	}
	/**
	*  Returns a new **ConstructorFragment** for %%obj%%.
	*/
	static from(obj) {
		if (ConstructorFragment.isFragment(obj)) return obj;
		if (typeof obj === "string") try {
			return ConstructorFragment.from(lex(obj));
		} catch (error) {
			assertArgument(false, "invalid constuctor fragment", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			consumeKeywords(obj, setify(["constructor"]));
			const inputs = consumeParams(obj);
			const payable = !!consumeKeywords(obj, KwVisibDeploy).has("payable");
			const gas = consumeGas(obj);
			consumeEoi(obj);
			return new ConstructorFragment(_guard$2, "constructor", inputs, payable, gas);
		}
		return new ConstructorFragment(_guard$2, "constructor", obj.inputs ? obj.inputs.map(ParamType.from) : [], !!obj.payable, obj.gas != null ? obj.gas : null);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is a
	*  **ConstructorFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === ConstructorFragmentInternal;
	}
};
/**
*  A Fragment which represents a method.
*/
var FallbackFragment = class FallbackFragment extends Fragment {
	/**
	*  If the function can be sent value during invocation.
	*/
	payable;
	constructor(guard, inputs, payable) {
		super(guard, "fallback", inputs);
		Object.defineProperty(this, internal, { value: FallbackFragmentInternal });
		defineProperties(this, { payable });
	}
	/**
	*  Returns a string representation of this fallback as %%format%%.
	*/
	format(format) {
		const type = this.inputs.length === 0 ? "receive" : "fallback";
		if (format === "json") {
			const stateMutability = this.payable ? "payable" : "nonpayable";
			return JSON.stringify({
				type,
				stateMutability
			});
		}
		return `${type}()${this.payable ? " payable" : ""}`;
	}
	/**
	*  Returns a new **FallbackFragment** for %%obj%%.
	*/
	static from(obj) {
		if (FallbackFragment.isFragment(obj)) return obj;
		if (typeof obj === "string") try {
			return FallbackFragment.from(lex(obj));
		} catch (error) {
			assertArgument(false, "invalid fallback fragment", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			const errorObj = obj.toString();
			assertArgument(obj.peekKeyword(setify(["fallback", "receive"])), "type must be fallback or receive", "obj", errorObj);
			if (obj.popKeyword(setify(["fallback", "receive"])) === "receive") {
				const inputs = consumeParams(obj);
				assertArgument(inputs.length === 0, `receive cannot have arguments`, "obj.inputs", inputs);
				consumeKeywords(obj, setify(["payable"]));
				consumeEoi(obj);
				return new FallbackFragment(_guard$2, [], true);
			}
			let inputs = consumeParams(obj);
			if (inputs.length) assertArgument(inputs.length === 1 && inputs[0].type === "bytes", "invalid fallback inputs", "obj.inputs", inputs.map((i) => i.format("minimal")).join(", "));
			else inputs = [ParamType.from("bytes")];
			const mutability = consumeMutability(obj);
			assertArgument(mutability === "nonpayable" || mutability === "payable", "fallback cannot be constants", "obj.stateMutability", mutability);
			if (consumeKeywords(obj, setify(["returns"])).has("returns")) {
				const outputs = consumeParams(obj);
				assertArgument(outputs.length === 1 && outputs[0].type === "bytes", "invalid fallback outputs", "obj.outputs", outputs.map((i) => i.format("minimal")).join(", "));
			}
			consumeEoi(obj);
			return new FallbackFragment(_guard$2, inputs, mutability === "payable");
		}
		if (obj.type === "receive") return new FallbackFragment(_guard$2, [], true);
		if (obj.type === "fallback") {
			const inputs = [ParamType.from("bytes")];
			const payable = obj.stateMutability === "payable";
			return new FallbackFragment(_guard$2, inputs, payable);
		}
		assertArgument(false, "invalid fallback description", "obj", obj);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is a
	*  **FallbackFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === FallbackFragmentInternal;
	}
};
/**
*  A Fragment which represents a method.
*/
var FunctionFragment = class FunctionFragment extends NamedFragment {
	/**
	*  If the function is constant (e.g. ``pure`` or ``view`` functions).
	*/
	constant;
	/**
	*  The returned types for the result of calling this function.
	*/
	outputs;
	/**
	*  The state mutability (e.g. ``payable``, ``nonpayable``, ``view``
	*  or ``pure``)
	*/
	stateMutability;
	/**
	*  If the function can be sent value during invocation.
	*/
	payable;
	/**
	*  The recommended gas limit to send when calling this function.
	*/
	gas;
	/**
	*  @private
	*/
	constructor(guard, name, stateMutability, inputs, outputs, gas) {
		super(guard, "function", name, inputs);
		Object.defineProperty(this, internal, { value: FunctionFragmentInternal });
		outputs = Object.freeze(outputs.slice());
		const constant = stateMutability === "view" || stateMutability === "pure";
		const payable = stateMutability === "payable";
		defineProperties(this, {
			constant,
			gas,
			outputs,
			payable,
			stateMutability
		});
	}
	/**
	*  The Function selector.
	*/
	get selector() {
		return id(this.format("sighash")).substring(0, 10);
	}
	/**
	*  Returns a string representation of this function as %%format%%.
	*/
	format(format) {
		if (format == null) format = "sighash";
		if (format === "json") return JSON.stringify({
			type: "function",
			name: this.name,
			constant: this.constant,
			stateMutability: this.stateMutability !== "nonpayable" ? this.stateMutability : void 0,
			payable: this.payable,
			gas: this.gas != null ? this.gas : void 0,
			inputs: this.inputs.map((i) => JSON.parse(i.format(format))),
			outputs: this.outputs.map((o) => JSON.parse(o.format(format)))
		});
		const result = [];
		if (format !== "sighash") result.push("function");
		result.push(this.name + joinParams(format, this.inputs));
		if (format !== "sighash") {
			if (this.stateMutability !== "nonpayable") result.push(this.stateMutability);
			if (this.outputs && this.outputs.length) {
				result.push("returns");
				result.push(joinParams(format, this.outputs));
			}
			if (this.gas != null) result.push(`@${this.gas.toString()}`);
		}
		return result.join(" ");
	}
	/**
	*  Return the selector for a function with %%name%% and %%params%%.
	*/
	static getSelector(name, params) {
		params = (params || []).map((p) => ParamType.from(p));
		return new FunctionFragment(_guard$2, name, "view", params, [], null).selector;
	}
	/**
	*  Returns a new **FunctionFragment** for %%obj%%.
	*/
	static from(obj) {
		if (FunctionFragment.isFragment(obj)) return obj;
		if (typeof obj === "string") try {
			return FunctionFragment.from(lex(obj));
		} catch (error) {
			assertArgument(false, "invalid function fragment", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			const name = consumeName("function", obj);
			const inputs = consumeParams(obj);
			const mutability = consumeMutability(obj);
			let outputs = [];
			if (consumeKeywords(obj, setify(["returns"])).has("returns")) outputs = consumeParams(obj);
			const gas = consumeGas(obj);
			consumeEoi(obj);
			return new FunctionFragment(_guard$2, name, mutability, inputs, outputs, gas);
		}
		let stateMutability = obj.stateMutability;
		if (stateMutability == null) {
			stateMutability = "payable";
			if (typeof obj.constant === "boolean") {
				stateMutability = "view";
				if (!obj.constant) {
					stateMutability = "payable";
					if (typeof obj.payable === "boolean" && !obj.payable) stateMutability = "nonpayable";
				}
			} else if (typeof obj.payable === "boolean" && !obj.payable) stateMutability = "nonpayable";
		}
		return new FunctionFragment(_guard$2, obj.name, stateMutability, obj.inputs ? obj.inputs.map(ParamType.from) : [], obj.outputs ? obj.outputs.map(ParamType.from) : [], obj.gas != null ? obj.gas : null);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is a
	*  **FunctionFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === FunctionFragmentInternal;
	}
};
/**
*  A Fragment which represents a structure.
*/
var StructFragment = class StructFragment extends NamedFragment {
	/**
	*  @private
	*/
	constructor(guard, name, inputs) {
		super(guard, "struct", name, inputs);
		Object.defineProperty(this, internal, { value: StructFragmentInternal });
	}
	/**
	*  Returns a string representation of this struct as %%format%%.
	*/
	format() {
		throw new Error("@TODO");
	}
	/**
	*  Returns a new **StructFragment** for %%obj%%.
	*/
	static from(obj) {
		if (typeof obj === "string") try {
			return StructFragment.from(lex(obj));
		} catch (error) {
			assertArgument(false, "invalid struct fragment", "obj", obj);
		}
		else if (obj instanceof TokenString) {
			const name = consumeName("struct", obj);
			const inputs = consumeParams(obj);
			consumeEoi(obj);
			return new StructFragment(_guard$2, name, inputs);
		}
		return new StructFragment(_guard$2, obj.name, obj.inputs ? obj.inputs.map(ParamType.from) : []);
	}
	/**
	*  Returns ``true`` and provides a type guard if %%value%% is a
	*  **StructFragment**.
	*/
	static isFragment(value) {
		return value && value[internal] === StructFragmentInternal;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/abi-coder.js
/**
*  When sending values to or receiving values from a [[Contract]], the
*  data is generally encoded using the [ABI standard](link-solc-abi).
*
*  The AbiCoder provides a utility to encode values to ABI data and
*  decode values from ABI data.
*
*  Most of the time, developers should favour the [[Contract]] class,
*  which further abstracts a lot of the finer details of ABI data.
*
*  @_section api/abi/abi-coder:ABI Encoding
*/
const PanicReasons$1 = /* @__PURE__ */ new Map();
PanicReasons$1.set(0, "GENERIC_PANIC");
PanicReasons$1.set(1, "ASSERT_FALSE");
PanicReasons$1.set(17, "OVERFLOW");
PanicReasons$1.set(18, "DIVIDE_BY_ZERO");
PanicReasons$1.set(33, "ENUM_RANGE_ERROR");
PanicReasons$1.set(34, "BAD_STORAGE_DATA");
PanicReasons$1.set(49, "STACK_UNDERFLOW");
PanicReasons$1.set(50, "ARRAY_RANGE_ERROR");
PanicReasons$1.set(65, "OUT_OF_MEMORY");
PanicReasons$1.set(81, "UNINITIALIZED_FUNCTION_CALL");
const paramTypeBytes = /* @__PURE__ */ new RegExp(/^bytes([0-9]*)$/);
const paramTypeNumber = /* @__PURE__ */ new RegExp(/^(u?int)([0-9]*)$/);
let defaultCoder = null;
let defaultMaxInflation = 1024;
function getBuiltinCallException(action, tx, data, abiCoder) {
	let message = "missing revert data";
	let reason = null;
	const invocation = null;
	let revert = null;
	if (data) {
		message = "execution reverted";
		const bytes = getBytes(data);
		data = hexlify(data);
		if (bytes.length === 0) {
			message += " (no data present; likely require(false) occurred";
			reason = "require(false)";
		} else if (bytes.length % 32 !== 4) message += " (could not decode reason; invalid data length)";
		else if (hexlify(bytes.slice(0, 4)) === "0x08c379a0") try {
			reason = abiCoder.decode(["string"], bytes.slice(4))[0];
			revert = {
				signature: "Error(string)",
				name: "Error",
				args: [reason]
			};
			message += `: ${JSON.stringify(reason)}`;
		} catch (error) {
			message += " (could not decode reason; invalid string data)";
		}
		else if (hexlify(bytes.slice(0, 4)) === "0x4e487b71") try {
			const code = Number(abiCoder.decode(["uint256"], bytes.slice(4))[0]);
			revert = {
				signature: "Panic(uint256)",
				name: "Panic",
				args: [code]
			};
			reason = `Panic due to ${PanicReasons$1.get(code) || "UNKNOWN"}(${code})`;
			message += `: ${reason}`;
		} catch (error) {
			message += " (could not decode panic code)";
		}
		else message += " (unknown custom error)";
	}
	const transaction = {
		to: tx.to ? getAddress(tx.to) : null,
		data: tx.data || "0x"
	};
	if (tx.from) transaction.from = getAddress(tx.from);
	return makeError(message, "CALL_EXCEPTION", {
		action,
		data,
		reason,
		transaction,
		invocation,
		revert
	});
}
/**
*  The **AbiCoder** is a low-level class responsible for encoding JavaScript
*  values into binary data and decoding binary data into JavaScript values.
*/
var AbiCoder = class AbiCoder {
	#getCoder(param) {
		if (param.isArray()) return new ArrayCoder(this.#getCoder(param.arrayChildren), param.arrayLength, param.name);
		if (param.isTuple()) return new TupleCoder(param.components.map((c) => this.#getCoder(c)), param.name);
		switch (param.baseType) {
			case "address": return new AddressCoder(param.name);
			case "bool": return new BooleanCoder(param.name);
			case "string": return new StringCoder(param.name);
			case "bytes": return new BytesCoder(param.name);
			case "": return new NullCoder(param.name);
		}
		let match = param.type.match(paramTypeNumber);
		if (match) {
			let size = parseInt(match[2] || "256");
			assertArgument(size !== 0 && size <= 256 && size % 8 === 0, "invalid " + match[1] + " bit length", "param", param);
			return new NumberCoder(size / 8, match[1] === "int", param.name);
		}
		match = param.type.match(paramTypeBytes);
		if (match) {
			let size = parseInt(match[1]);
			assertArgument(size !== 0 && size <= 32, "invalid bytes length", "param", param);
			return new FixedBytesCoder(size, param.name);
		}
		assertArgument(false, "invalid type", "type", param.type);
	}
	/**
	*  Get the default values for the given %%types%%.
	*
	*  For example, a ``uint`` is by default ``0`` and ``bool``
	*  is by default ``false``.
	*/
	getDefaultValue(types) {
		return new TupleCoder(types.map((type) => this.#getCoder(ParamType.from(type))), "_").defaultValue();
	}
	/**
	*  Encode the %%values%% as the %%types%% into ABI data.
	*
	*  @returns DataHexstring
	*/
	encode(types, values) {
		assertArgumentCount(values.length, types.length, "types/values length mismatch");
		const coder = new TupleCoder(types.map((type) => this.#getCoder(ParamType.from(type))), "_");
		const writer = new Writer();
		coder.encode(writer, values);
		return writer.data;
	}
	/**
	*  Decode the ABI %%data%% as the %%types%% into values.
	*
	*  If %%loose%% decoding is enabled, then strict padding is
	*  not enforced. Some older versions of Solidity incorrectly
	*  padded event data emitted from ``external`` functions.
	*/
	decode(types, data, loose) {
		return new TupleCoder(types.map((type) => this.#getCoder(ParamType.from(type))), "_").decode(new Reader(data, loose, defaultMaxInflation));
	}
	static _setDefaultMaxInflation(value) {
		assertArgument(typeof value === "number" && Number.isInteger(value), "invalid defaultMaxInflation factor", "value", value);
		defaultMaxInflation = value;
	}
	/**
	*  Returns the shared singleton instance of a default [[AbiCoder]].
	*
	*  On the first call, the instance is created internally.
	*/
	static defaultAbiCoder() {
		if (defaultCoder == null) defaultCoder = new AbiCoder();
		return defaultCoder;
	}
	/**
	*  Returns an ethers-compatible [[CallExceptionError]] Error for the given
	*  result %%data%% for the [[CallExceptionAction]] %%action%% against
	*  the Transaction %%tx%%.
	*/
	static getBuiltinCallException(action, tx, data) {
		return getBuiltinCallException(action, tx, data, AbiCoder.defaultAbiCoder());
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/abi/interface.js
/**
*  The Interface class is a low-level class that accepts an
*  ABI and provides all the necessary functionality to encode
*  and decode paramaters to and results from methods, events
*  and errors.
*
*  It also provides several convenience methods to automatically
*  search and find matching transactions and events to parse them.
*
*  @_subsection api/abi:Interfaces  [interfaces]
*/
/**
*  When using the [[Interface-parseLog]] to automatically match a Log to its event
*  for parsing, a **LogDescription** is returned.
*/
var LogDescription = class {
	/**
	*  The matching fragment for the ``topic0``.
	*/
	fragment;
	/**
	*  The name of the Event.
	*/
	name;
	/**
	*  The full Event signature.
	*/
	signature;
	/**
	*  The topic hash for the Event.
	*/
	topic;
	/**
	*  The arguments passed into the Event with ``emit``.
	*/
	args;
	/**
	*  @_ignore:
	*/
	constructor(fragment, topic, args) {
		const name = fragment.name, signature = fragment.format();
		defineProperties(this, {
			fragment,
			name,
			signature,
			topic,
			args
		});
	}
};
/**
*  When using the [[Interface-parseTransaction]] to automatically match
*  a transaction data to its function for parsing,
*  a **TransactionDescription** is returned.
*/
var TransactionDescription = class {
	/**
	*  The matching fragment from the transaction ``data``.
	*/
	fragment;
	/**
	*  The name of the Function from the transaction ``data``.
	*/
	name;
	/**
	*  The arguments passed to the Function from the transaction ``data``.
	*/
	args;
	/**
	*  The full Function signature from the transaction ``data``.
	*/
	signature;
	/**
	*  The selector for the Function from the transaction ``data``.
	*/
	selector;
	/**
	*  The ``value`` (in wei) from the transaction.
	*/
	value;
	/**
	*  @_ignore:
	*/
	constructor(fragment, selector, args, value) {
		const name = fragment.name, signature = fragment.format();
		defineProperties(this, {
			fragment,
			name,
			args,
			signature,
			selector,
			value
		});
	}
};
/**
*  When using the [[Interface-parseError]] to automatically match an
*  error for a call result for parsing, an **ErrorDescription** is returned.
*/
var ErrorDescription = class {
	/**
	*  The matching fragment.
	*/
	fragment;
	/**
	*  The name of the Error.
	*/
	name;
	/**
	*  The arguments passed to the Error with ``revert``.
	*/
	args;
	/**
	*  The full Error signature.
	*/
	signature;
	/**
	*  The selector for the Error.
	*/
	selector;
	/**
	*  @_ignore:
	*/
	constructor(fragment, selector, args) {
		const name = fragment.name, signature = fragment.format();
		defineProperties(this, {
			fragment,
			name,
			args,
			signature,
			selector
		});
	}
};
/**
*  An **Indexed** is used as a value when a value that does not
*  fit within a topic (i.e. not a fixed-length, 32-byte type). It
*  is the ``keccak256`` of the value, and used for types such as
*  arrays, tuples, bytes and strings.
*/
var Indexed = class {
	/**
	*  The ``keccak256`` of the value logged.
	*/
	hash;
	/**
	*  @_ignore:
	*/
	_isIndexed;
	/**
	*  Returns ``true`` if %%value%% is an **Indexed**.
	*
	*  This provides a Type Guard for property access.
	*/
	static isIndexed(value) {
		return !!(value && value._isIndexed);
	}
	/**
	*  @_ignore:
	*/
	constructor(hash) {
		defineProperties(this, {
			hash,
			_isIndexed: true
		});
	}
};
const PanicReasons = {
	"0": "generic panic",
	"1": "assert(false)",
	"17": "arithmetic overflow",
	"18": "division or modulo by zero",
	"33": "enum overflow",
	"34": "invalid encoded storage byte array accessed",
	"49": "out-of-bounds array access; popping on an empty array",
	"50": "out-of-bounds access of an array or bytesN",
	"65": "out of memory",
	"81": "uninitialized function"
};
const BuiltinErrors = {
	"0x08c379a0": {
		signature: "Error(string)",
		name: "Error",
		inputs: ["string"],
		reason: (message) => {
			return `reverted with reason string ${JSON.stringify(message)}`;
		}
	},
	"0x4e487b71": {
		signature: "Panic(uint256)",
		name: "Panic",
		inputs: ["uint256"],
		reason: (code) => {
			let reason = "unknown panic code";
			if (code >= 0 && code <= 255 && PanicReasons[code.toString()]) reason = PanicReasons[code.toString()];
			return `reverted with panic code 0x${code.toString(16)} (${reason})`;
		}
	}
};
/**
*  An Interface abstracts many of the low-level details for
*  encoding and decoding the data on the blockchain.
*
*  An ABI provides information on how to encode data to send to
*  a Contract, how to decode the results and events and how to
*  interpret revert errors.
*
*  The ABI can be specified by [any supported format](InterfaceAbi).
*/
var Interface = class Interface {
	/**
	*  All the Contract ABI members (i.e. methods, events, errors, etc).
	*/
	fragments;
	/**
	*  The Contract constructor.
	*/
	deploy;
	/**
	*  The Fallback method, if any.
	*/
	fallback;
	/**
	*  If receiving ether is supported.
	*/
	receive;
	#errors;
	#events;
	#functions;
	#abiCoder;
	/**
	*  Create a new Interface for the %%fragments%%.
	*/
	constructor(fragments) {
		let abi = [];
		if (typeof fragments === "string") abi = JSON.parse(fragments);
		else abi = fragments;
		this.#functions = /* @__PURE__ */ new Map();
		this.#errors = /* @__PURE__ */ new Map();
		this.#events = /* @__PURE__ */ new Map();
		const frags = [];
		for (const a of abi) try {
			frags.push(Fragment.from(a));
		} catch (error) {
			console.log(`[Warning] Invalid Fragment ${JSON.stringify(a)}:`, error.message);
		}
		defineProperties(this, { fragments: Object.freeze(frags) });
		let fallback = null;
		let receive = false;
		this.#abiCoder = this.getAbiCoder();
		this.fragments.forEach((fragment, index) => {
			let bucket;
			switch (fragment.type) {
				case "constructor":
					if (this.deploy) {
						console.log("duplicate definition - constructor");
						return;
					}
					defineProperties(this, { deploy: fragment });
					return;
				case "fallback":
					if (fragment.inputs.length === 0) receive = true;
					else {
						assertArgument(!fallback || fragment.payable !== fallback.payable, "conflicting fallback fragments", `fragments[${index}]`, fragment);
						fallback = fragment;
						receive = fallback.payable;
					}
					return;
				case "function":
					bucket = this.#functions;
					break;
				case "event":
					bucket = this.#events;
					break;
				case "error":
					bucket = this.#errors;
					break;
				default: return;
			}
			const signature = fragment.format();
			if (bucket.has(signature)) return;
			bucket.set(signature, fragment);
		});
		if (!this.deploy) defineProperties(this, { deploy: ConstructorFragment.from("constructor()") });
		defineProperties(this, {
			fallback,
			receive
		});
	}
	/**
	*  Returns the entire Human-Readable ABI, as an array of
	*  signatures, optionally as %%minimal%% strings, which
	*  removes parameter names and unneceesary spaces.
	*/
	format(minimal) {
		const format = minimal ? "minimal" : "full";
		return this.fragments.map((f) => f.format(format));
	}
	/**
	*  Return the JSON-encoded ABI. This is the format Solidiy
	*  returns.
	*/
	formatJson() {
		const abi = this.fragments.map((f) => f.format("json"));
		return JSON.stringify(abi.map((j) => JSON.parse(j)));
	}
	/**
	*  The ABI coder that will be used to encode and decode binary
	*  data.
	*/
	getAbiCoder() {
		return AbiCoder.defaultAbiCoder();
	}
	#getFunction(key, values, forceUnique) {
		if (isHexString(key)) {
			const selector = key.toLowerCase();
			for (const fragment of this.#functions.values()) if (selector === fragment.selector) return fragment;
			return null;
		}
		if (key.indexOf("(") === -1) {
			const matching = [];
			for (const [name, fragment] of this.#functions) if (name.split("(")[0] === key) matching.push(fragment);
			if (values) {
				const lastValue = values.length > 0 ? values[values.length - 1] : null;
				let valueLength = values.length;
				let allowOptions = true;
				if (Typed.isTyped(lastValue) && lastValue.type === "overrides") {
					allowOptions = false;
					valueLength--;
				}
				for (let i = matching.length - 1; i >= 0; i--) {
					const inputs = matching[i].inputs.length;
					if (inputs !== valueLength && (!allowOptions || inputs !== valueLength - 1)) matching.splice(i, 1);
				}
				for (let i = matching.length - 1; i >= 0; i--) {
					const inputs = matching[i].inputs;
					for (let j = 0; j < values.length; j++) {
						if (!Typed.isTyped(values[j])) continue;
						if (j >= inputs.length) {
							if (values[j].type === "overrides") continue;
							matching.splice(i, 1);
							break;
						}
						if (values[j].type !== inputs[j].baseType) {
							matching.splice(i, 1);
							break;
						}
					}
				}
			}
			if (matching.length === 1 && values && values.length !== matching[0].inputs.length) {
				const lastArg = values[values.length - 1];
				if (lastArg == null || Array.isArray(lastArg) || typeof lastArg !== "object") matching.splice(0, 1);
			}
			if (matching.length === 0) return null;
			if (matching.length > 1 && forceUnique) assertArgument(false, `ambiguous function description (i.e. matches ${matching.map((m) => JSON.stringify(m.format())).join(", ")})`, "key", key);
			return matching[0];
		}
		const result = this.#functions.get(FunctionFragment.from(key).format());
		if (result) return result;
		return null;
	}
	/**
	*  Get the function name for %%key%%, which may be a function selector,
	*  function name or function signature that belongs to the ABI.
	*/
	getFunctionName(key) {
		const fragment = this.#getFunction(key, null, false);
		assertArgument(fragment, "no matching function", "key", key);
		return fragment.name;
	}
	/**
	*  Returns true if %%key%% (a function selector, function name or
	*  function signature) is present in the ABI.
	*
	*  In the case of a function name, the name may be ambiguous, so
	*  accessing the [[FunctionFragment]] may require refinement.
	*/
	hasFunction(key) {
		return !!this.#getFunction(key, null, false);
	}
	/**
	*  Get the [[FunctionFragment]] for %%key%%, which may be a function
	*  selector, function name or function signature that belongs to the ABI.
	*
	*  If %%values%% is provided, it will use the Typed API to handle
	*  ambiguous cases where multiple functions match by name.
	*
	*  If the %%key%% and %%values%% do not refine to a single function in
	*  the ABI, this will throw.
	*/
	getFunction(key, values) {
		return this.#getFunction(key, values || null, true);
	}
	/**
	*  Iterate over all functions, calling %%callback%%, sorted by their name.
	*/
	forEachFunction(callback) {
		const names = Array.from(this.#functions.keys());
		names.sort((a, b) => a.localeCompare(b));
		for (let i = 0; i < names.length; i++) {
			const name = names[i];
			callback(this.#functions.get(name), i);
		}
	}
	#getEvent(key, values, forceUnique) {
		if (isHexString(key)) {
			const eventTopic = key.toLowerCase();
			for (const fragment of this.#events.values()) if (eventTopic === fragment.topicHash) return fragment;
			return null;
		}
		if (key.indexOf("(") === -1) {
			const matching = [];
			for (const [name, fragment] of this.#events) if (name.split("(")[0] === key) matching.push(fragment);
			if (values) {
				for (let i = matching.length - 1; i >= 0; i--) if (matching[i].inputs.length < values.length) matching.splice(i, 1);
				for (let i = matching.length - 1; i >= 0; i--) {
					const inputs = matching[i].inputs;
					for (let j = 0; j < values.length; j++) {
						if (!Typed.isTyped(values[j])) continue;
						if (values[j].type !== inputs[j].baseType) {
							matching.splice(i, 1);
							break;
						}
					}
				}
			}
			if (matching.length === 0) return null;
			if (matching.length > 1 && forceUnique) assertArgument(false, `ambiguous event description (i.e. matches ${matching.map((m) => JSON.stringify(m.format())).join(", ")})`, "key", key);
			return matching[0];
		}
		const result = this.#events.get(EventFragment.from(key).format());
		if (result) return result;
		return null;
	}
	/**
	*  Get the event name for %%key%%, which may be a topic hash,
	*  event name or event signature that belongs to the ABI.
	*/
	getEventName(key) {
		const fragment = this.#getEvent(key, null, false);
		assertArgument(fragment, "no matching event", "key", key);
		return fragment.name;
	}
	/**
	*  Returns true if %%key%% (an event topic hash, event name or
	*  event signature) is present in the ABI.
	*
	*  In the case of an event name, the name may be ambiguous, so
	*  accessing the [[EventFragment]] may require refinement.
	*/
	hasEvent(key) {
		return !!this.#getEvent(key, null, false);
	}
	/**
	*  Get the [[EventFragment]] for %%key%%, which may be a topic hash,
	*  event name or event signature that belongs to the ABI.
	*
	*  If %%values%% is provided, it will use the Typed API to handle
	*  ambiguous cases where multiple events match by name.
	*
	*  If the %%key%% and %%values%% do not refine to a single event in
	*  the ABI, this will throw.
	*/
	getEvent(key, values) {
		return this.#getEvent(key, values || null, true);
	}
	/**
	*  Iterate over all events, calling %%callback%%, sorted by their name.
	*/
	forEachEvent(callback) {
		const names = Array.from(this.#events.keys());
		names.sort((a, b) => a.localeCompare(b));
		for (let i = 0; i < names.length; i++) {
			const name = names[i];
			callback(this.#events.get(name), i);
		}
	}
	/**
	*  Get the [[ErrorFragment]] for %%key%%, which may be an error
	*  selector, error name or error signature that belongs to the ABI.
	*
	*  If %%values%% is provided, it will use the Typed API to handle
	*  ambiguous cases where multiple errors match by name.
	*
	*  If the %%key%% and %%values%% do not refine to a single error in
	*  the ABI, this will throw.
	*/
	getError(key, values) {
		if (isHexString(key)) {
			const selector = key.toLowerCase();
			if (BuiltinErrors[selector]) return ErrorFragment.from(BuiltinErrors[selector].signature);
			for (const fragment of this.#errors.values()) if (selector === fragment.selector) return fragment;
			return null;
		}
		if (key.indexOf("(") === -1) {
			const matching = [];
			for (const [name, fragment] of this.#errors) if (name.split("(")[0] === key) matching.push(fragment);
			if (matching.length === 0) {
				if (key === "Error") return ErrorFragment.from("error Error(string)");
				if (key === "Panic") return ErrorFragment.from("error Panic(uint256)");
				return null;
			} else if (matching.length > 1) assertArgument(false, `ambiguous error description (i.e. ${matching.map((m) => JSON.stringify(m.format())).join(", ")})`, "name", key);
			return matching[0];
		}
		key = ErrorFragment.from(key).format();
		if (key === "Error(string)") return ErrorFragment.from("error Error(string)");
		if (key === "Panic(uint256)") return ErrorFragment.from("error Panic(uint256)");
		const result = this.#errors.get(key);
		if (result) return result;
		return null;
	}
	/**
	*  Iterate over all errors, calling %%callback%%, sorted by their name.
	*/
	forEachError(callback) {
		const names = Array.from(this.#errors.keys());
		names.sort((a, b) => a.localeCompare(b));
		for (let i = 0; i < names.length; i++) {
			const name = names[i];
			callback(this.#errors.get(name), i);
		}
	}
	_decodeParams(params, data) {
		return this.#abiCoder.decode(params, data);
	}
	_encodeParams(params, values) {
		return this.#abiCoder.encode(params, values);
	}
	/**
	*  Encodes a ``tx.data`` object for deploying the Contract with
	*  the %%values%% as the constructor arguments.
	*/
	encodeDeploy(values) {
		return this._encodeParams(this.deploy.inputs, values || []);
	}
	/**
	*  Decodes the result %%data%% (e.g. from an ``eth_call``) for the
	*  specified error (see [[getError]] for valid values for
	*  %%key%%).
	*
	*  Most developers should prefer the [[parseCallResult]] method instead,
	*  which will automatically detect a ``CALL_EXCEPTION`` and throw the
	*  corresponding error.
	*/
	decodeErrorResult(fragment, data) {
		if (typeof fragment === "string") {
			const f = this.getError(fragment);
			assertArgument(f, "unknown error", "fragment", fragment);
			fragment = f;
		}
		assertArgument(dataSlice(data, 0, 4) === fragment.selector, `data signature does not match error ${fragment.name}.`, "data", data);
		return this._decodeParams(fragment.inputs, dataSlice(data, 4));
	}
	/**
	*  Encodes the transaction revert data for a call result that
	*  reverted from the the Contract with the sepcified %%error%%
	*  (see [[getError]] for valid values for %%fragment%%) with the %%values%%.
	*
	*  This is generally not used by most developers, unless trying to mock
	*  a result from a Contract.
	*/
	encodeErrorResult(fragment, values) {
		if (typeof fragment === "string") {
			const f = this.getError(fragment);
			assertArgument(f, "unknown error", "fragment", fragment);
			fragment = f;
		}
		return concat([fragment.selector, this._encodeParams(fragment.inputs, values || [])]);
	}
	/**
	*  Decodes the %%data%% from a transaction ``tx.data`` for
	*  the function specified (see [[getFunction]] for valid values
	*  for %%fragment%%).
	*
	*  Most developers should prefer the [[parseTransaction]] method
	*  instead, which will automatically detect the fragment.
	*/
	decodeFunctionData(fragment, data) {
		if (typeof fragment === "string") {
			const f = this.getFunction(fragment);
			assertArgument(f, "unknown function", "fragment", fragment);
			fragment = f;
		}
		assertArgument(dataSlice(data, 0, 4) === fragment.selector, `data signature does not match function ${fragment.name}.`, "data", data);
		return this._decodeParams(fragment.inputs, dataSlice(data, 4));
	}
	/**
	*  Encodes the ``tx.data`` for a transaction that calls the function
	*  specified (see [[getFunction]] for valid values for %%fragment%%) with
	*  the %%values%%.
	*/
	encodeFunctionData(fragment, values) {
		if (typeof fragment === "string") {
			const f = this.getFunction(fragment);
			assertArgument(f, "unknown function", "fragment", fragment);
			fragment = f;
		}
		return concat([fragment.selector, this._encodeParams(fragment.inputs, values || [])]);
	}
	/**
	*  Decodes the result %%data%% (e.g. from an ``eth_call``) for the
	*  specified function (see [[getFunction]] for valid values for
	*  %%key%%).
	*
	*  Most developers should prefer the [[parseCallResult]] method instead,
	*  which will automatically detect a ``CALL_EXCEPTION`` and throw the
	*  corresponding error.
	*/
	decodeFunctionResult(fragment, data) {
		if (typeof fragment === "string") {
			const f = this.getFunction(fragment);
			assertArgument(f, "unknown function", "fragment", fragment);
			fragment = f;
		}
		let message = "invalid length for result data";
		const bytes = getBytesCopy(data);
		if (bytes.length % 32 === 0) try {
			return this.#abiCoder.decode(fragment.outputs, bytes);
		} catch (error) {
			message = "could not decode result data";
		}
		assert(false, message, "BAD_DATA", {
			value: hexlify(bytes),
			info: {
				method: fragment.name,
				signature: fragment.format()
			}
		});
	}
	makeError(_data, tx) {
		const data = getBytes(_data, "data");
		const error = AbiCoder.getBuiltinCallException("call", tx, data);
		if (error.message.startsWith("execution reverted (unknown custom error)")) {
			const selector = hexlify(data.slice(0, 4));
			const ef = this.getError(selector);
			if (ef) try {
				const args = this.#abiCoder.decode(ef.inputs, data.slice(4));
				error.revert = {
					name: ef.name,
					signature: ef.format(),
					args
				};
				error.reason = error.revert.signature;
				error.message = `execution reverted: ${error.reason}`;
			} catch (e) {
				error.message = `execution reverted (coult not decode custom error)`;
			}
		}
		const parsed = this.parseTransaction(tx);
		if (parsed) error.invocation = {
			method: parsed.name,
			signature: parsed.signature,
			args: parsed.args
		};
		return error;
	}
	/**
	*  Encodes the result data (e.g. from an ``eth_call``) for the
	*  specified function (see [[getFunction]] for valid values
	*  for %%fragment%%) with %%values%%.
	*
	*  This is generally not used by most developers, unless trying to mock
	*  a result from a Contract.
	*/
	encodeFunctionResult(fragment, values) {
		if (typeof fragment === "string") {
			const f = this.getFunction(fragment);
			assertArgument(f, "unknown function", "fragment", fragment);
			fragment = f;
		}
		return hexlify(this.#abiCoder.encode(fragment.outputs, values || []));
	}
	encodeFilterTopics(fragment, values) {
		if (typeof fragment === "string") {
			const f = this.getEvent(fragment);
			assertArgument(f, "unknown event", "eventFragment", fragment);
			fragment = f;
		}
		assert(values.length <= fragment.inputs.length, `too many arguments for ${fragment.format()}`, "UNEXPECTED_ARGUMENT", {
			count: values.length,
			expectedCount: fragment.inputs.length
		});
		const topics = [];
		if (!fragment.anonymous) topics.push(fragment.topicHash);
		const encodeTopic = (param, value) => {
			if (param.type === "string") return id(value);
			else if (param.type === "bytes") return keccak256(hexlify(value));
			if (param.type === "bool" && typeof value === "boolean") value = value ? "0x01" : "0x00";
			else if (param.type.match(/^u?int/)) value = toBeHex(value);
			else if (param.type.match(/^bytes/)) value = zeroPadBytes(value, 32);
			else if (param.type === "address") this.#abiCoder.encode(["address"], [value]);
			return zeroPadValue(hexlify(value), 32);
		};
		values.forEach((value, index) => {
			const param = fragment.inputs[index];
			if (!param.indexed) {
				assertArgument(value == null, "cannot filter non-indexed parameters; must be null", "contract." + param.name, value);
				return;
			}
			if (value == null) topics.push(null);
			else if (param.baseType === "array" || param.baseType === "tuple") assertArgument(false, "filtering with tuples or arrays not supported", "contract." + param.name, value);
			else if (Array.isArray(value)) topics.push(value.map((value) => encodeTopic(param, value)));
			else topics.push(encodeTopic(param, value));
		});
		while (topics.length && topics[topics.length - 1] === null) topics.pop();
		return topics;
	}
	encodeEventLog(fragment, values) {
		if (typeof fragment === "string") {
			const f = this.getEvent(fragment);
			assertArgument(f, "unknown event", "eventFragment", fragment);
			fragment = f;
		}
		const topics = [];
		const dataTypes = [];
		const dataValues = [];
		if (!fragment.anonymous) topics.push(fragment.topicHash);
		assertArgument(values.length === fragment.inputs.length, "event arguments/values mismatch", "values", values);
		fragment.inputs.forEach((param, index) => {
			const value = values[index];
			if (param.indexed) {
				if (param.type === "string") topics.push(id(value));
				else if (param.type === "bytes") topics.push(keccak256(value));
				else if (param.baseType === "tuple" || param.baseType === "array") throw new Error("not implemented");
				else topics.push(this.#abiCoder.encode([param.type], [value]));
			} else {
				dataTypes.push(param);
				dataValues.push(value);
			}
		});
		return {
			data: this.#abiCoder.encode(dataTypes, dataValues),
			topics
		};
	}
	decodeEventLog(fragment, data, topics) {
		if (typeof fragment === "string") {
			const f = this.getEvent(fragment);
			assertArgument(f, "unknown event", "eventFragment", fragment);
			fragment = f;
		}
		if (topics != null && !fragment.anonymous) {
			const eventTopic = fragment.topicHash;
			assertArgument(isHexString(topics[0], 32) && topics[0].toLowerCase() === eventTopic, "fragment/topic mismatch", "topics[0]", topics[0]);
			topics = topics.slice(1);
		}
		const indexed = [];
		const nonIndexed = [];
		const dynamic = [];
		fragment.inputs.forEach((param, index) => {
			if (param.indexed) {
				if (param.type === "string" || param.type === "bytes" || param.baseType === "tuple" || param.baseType === "array") {
					indexed.push(ParamType.from({
						type: "bytes32",
						name: param.name
					}));
					dynamic.push(true);
				} else {
					indexed.push(param);
					dynamic.push(false);
				}
			} else {
				nonIndexed.push(param);
				dynamic.push(false);
			}
		});
		const resultIndexed = topics != null ? this.#abiCoder.decode(indexed, concat(topics)) : null;
		const resultNonIndexed = this.#abiCoder.decode(nonIndexed, data, true);
		const values = [];
		const keys = [];
		let nonIndexedIndex = 0, indexedIndex = 0;
		fragment.inputs.forEach((param, index) => {
			let value = null;
			if (param.indexed) {
				if (resultIndexed == null) value = new Indexed(null);
				else if (dynamic[index]) value = new Indexed(resultIndexed[indexedIndex++]);
				else try {
					value = resultIndexed[indexedIndex++];
				} catch (error) {
					value = error;
				}
			} else try {
				value = resultNonIndexed[nonIndexedIndex++];
			} catch (error) {
				value = error;
			}
			values.push(value);
			keys.push(param.name || null);
		});
		return Result.fromItems(values, keys);
	}
	/**
	*  Parses a transaction, finding the matching function and extracts
	*  the parameter values along with other useful function details.
	*
	*  If the matching function cannot be found, return null.
	*/
	parseTransaction(tx) {
		const data = getBytes(tx.data, "tx.data");
		const value = getBigInt(tx.value != null ? tx.value : 0, "tx.value");
		const fragment = this.getFunction(hexlify(data.slice(0, 4)));
		if (!fragment) return null;
		const args = this.#abiCoder.decode(fragment.inputs, data.slice(4));
		return new TransactionDescription(fragment, fragment.selector, args, value);
	}
	parseCallResult(data) {
		throw new Error("@TODO");
	}
	/**
	*  Parses a receipt log, finding the matching event and extracts
	*  the parameter values along with other useful event details.
	*
	*  If the matching event cannot be found, returns null.
	*/
	parseLog(log) {
		const fragment = this.getEvent(log.topics[0]);
		if (!fragment || fragment.anonymous) return null;
		return new LogDescription(fragment, fragment.topicHash, this.decodeEventLog(fragment, log.data, log.topics));
	}
	/**
	*  Parses a revert data, finding the matching error and extracts
	*  the parameter values along with other useful error details.
	*
	*  If the matching error cannot be found, returns null.
	*/
	parseError(data) {
		const hexData = hexlify(data);
		const fragment = this.getError(dataSlice(hexData, 0, 4));
		if (!fragment) return null;
		const args = this.#abiCoder.decode(fragment.inputs, dataSlice(hexData, 4));
		return new ErrorDescription(fragment, fragment.selector, args);
	}
	/**
	*  Creates a new [[Interface]] from the ABI %%value%%.
	*
	*  The %%value%% may be provided as an existing [[Interface]] object,
	*  a JSON-encoded ABI or any Human-Readable ABI format.
	*/
	static from(value) {
		if (value instanceof Interface) return value;
		if (typeof value === "string") return new Interface(JSON.parse(value));
		if (typeof value.formatJson === "function") return new Interface(value.formatJson());
		if (typeof value.format === "function") return new Interface(value.format("json"));
		return new Interface(value);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/providers/provider.js
/**
*  Returns a copy of %%req%% with all properties coerced to their strict
*  types.
*/
function copyRequest(req) {
	const result = {};
	if (req.to) result.to = req.to;
	if (req.from) result.from = req.from;
	if (req.data) result.data = hexlify(req.data);
	const bigIntKeys = "chainId,gasLimit,gasPrice,maxFeePerBlobGas,maxFeePerGas,maxPriorityFeePerGas,value".split(/,/);
	for (const key of bigIntKeys) {
		if (!(key in req) || req[key] == null) continue;
		result[key] = getBigInt(req[key], `request.${key}`);
	}
	const numberKeys = "type,nonce".split(/,/);
	for (const key of numberKeys) {
		if (!(key in req) || req[key] == null) continue;
		result[key] = getNumber(req[key], `request.${key}`);
	}
	if (req.accessList) result.accessList = accessListify(req.accessList);
	if (req.authorizationList) result.authorizationList = req.authorizationList.slice();
	if ("blockTag" in req) result.blockTag = req.blockTag;
	if ("enableCcipRead" in req) result.enableCcipRead = !!req.enableCcipRead;
	if ("customData" in req) result.customData = req.customData;
	if ("blobVersionedHashes" in req && req.blobVersionedHashes) result.blobVersionedHashes = req.blobVersionedHashes.slice();
	if ("kzg" in req) result.kzg = req.kzg;
	if ("blobWrapperVersion" in req) result.blobWrapperVersion = req.blobWrapperVersion;
	if ("blobs" in req && req.blobs) result.blobs = req.blobs.map((b) => {
		if (isBytesLike(b)) return hexlify(b);
		return Object.assign({}, b);
	});
	return result;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/providers/abstract-signer.js
/**
*  Generally the [[Wallet]] and [[JsonRpcSigner]] and their sub-classes
*  are sufficient for most developers, but this is provided to
*  fascilitate more complex Signers.
*
*  @_section: api/providers/abstract-signer: Subclassing Signer [abstract-signer]
*/
function checkProvider(signer, operation) {
	if (signer.provider) return signer.provider;
	assert(false, "missing provider", "UNSUPPORTED_OPERATION", { operation });
}
async function populate(signer, tx) {
	let pop = copyRequest(tx);
	if (pop.to != null) pop.to = resolveAddress(pop.to, signer);
	if (pop.from != null) {
		const from = pop.from;
		pop.from = Promise.all([signer.getAddress(), resolveAddress(from, signer)]).then(([address, from]) => {
			assertArgument(address.toLowerCase() === from.toLowerCase(), "transaction from mismatch", "tx.from", from);
			return address;
		});
	} else pop.from = signer.getAddress();
	return await resolveProperties(pop);
}
/**
*  An **AbstractSigner** includes most of teh functionality required
*  to get a [[Signer]] working as expected, but requires a few
*  Signer-specific methods be overridden.
*
*/
var AbstractSigner = class {
	/**
	*  The provider this signer is connected to.
	*/
	provider;
	/**
	*  Creates a new Signer connected to %%provider%%.
	*/
	constructor(provider) {
		defineProperties(this, { provider: provider || null });
	}
	async getNonce(blockTag) {
		return checkProvider(this, "getTransactionCount").getTransactionCount(await this.getAddress(), blockTag);
	}
	async populateCall(tx) {
		return await populate(this, tx);
	}
	async populateTransaction(tx) {
		const provider = checkProvider(this, "populateTransaction");
		const pop = await populate(this, tx);
		if (pop.nonce == null) pop.nonce = await this.getNonce("pending");
		if (pop.gasLimit == null) pop.gasLimit = await this.estimateGas(pop);
		const network = await this.provider.getNetwork();
		if (pop.chainId != null) assertArgument(getBigInt(pop.chainId) === network.chainId, "transaction chainId mismatch", "tx.chainId", tx.chainId);
		else pop.chainId = network.chainId;
		const hasEip1559 = pop.maxFeePerGas != null || pop.maxPriorityFeePerGas != null;
		if (pop.gasPrice != null && (pop.type === 2 || hasEip1559)) assertArgument(false, "eip-1559 transaction do not support gasPrice", "tx", tx);
		else if ((pop.type === 0 || pop.type === 1) && hasEip1559) assertArgument(false, "pre-eip-1559 transaction do not support maxFeePerGas/maxPriorityFeePerGas", "tx", tx);
		if ((pop.type === 2 || pop.type == null) && pop.maxFeePerGas != null && pop.maxPriorityFeePerGas != null) pop.type = 2;
		else if (pop.type === 0 || pop.type === 1) {
			const feeData = await provider.getFeeData();
			assert(feeData.gasPrice != null, "network does not support gasPrice", "UNSUPPORTED_OPERATION", { operation: "getGasPrice" });
			if (pop.gasPrice == null) pop.gasPrice = feeData.gasPrice;
		} else {
			const feeData = await provider.getFeeData();
			if (pop.type == null) {
				if (feeData.maxFeePerGas != null && feeData.maxPriorityFeePerGas != null) {
					if (pop.authorizationList && pop.authorizationList.length) pop.type = 4;
					else pop.type = 2;
					if (pop.gasPrice != null) {
						const gasPrice = pop.gasPrice;
						delete pop.gasPrice;
						pop.maxFeePerGas = gasPrice;
						pop.maxPriorityFeePerGas = gasPrice;
					} else {
						if (pop.maxFeePerGas == null) pop.maxFeePerGas = feeData.maxFeePerGas;
						if (pop.maxPriorityFeePerGas == null) pop.maxPriorityFeePerGas = feeData.maxPriorityFeePerGas;
					}
				} else if (feeData.gasPrice != null) {
					assert(!hasEip1559, "network does not support EIP-1559", "UNSUPPORTED_OPERATION", { operation: "populateTransaction" });
					if (pop.gasPrice == null) pop.gasPrice = feeData.gasPrice;
					pop.type = 0;
				} else assert(false, "failed to get consistent fee data", "UNSUPPORTED_OPERATION", { operation: "signer.getFeeData" });
			} else if (pop.type === 2 || pop.type === 3 || pop.type === 4) {
				if (pop.maxFeePerGas == null) pop.maxFeePerGas = feeData.maxFeePerGas;
				if (pop.maxPriorityFeePerGas == null) pop.maxPriorityFeePerGas = feeData.maxPriorityFeePerGas;
			}
		}
		return await resolveProperties(pop);
	}
	async populateAuthorization(_auth) {
		const auth = Object.assign({}, _auth);
		if (auth.chainId == null) auth.chainId = (await checkProvider(this, "getNetwork").getNetwork()).chainId;
		if (auth.nonce == null) auth.nonce = await this.getNonce();
		return auth;
	}
	async estimateGas(tx) {
		return checkProvider(this, "estimateGas").estimateGas(await this.populateCall(tx));
	}
	async call(tx) {
		return checkProvider(this, "call").call(await this.populateCall(tx));
	}
	async resolveName(name) {
		return await checkProvider(this, "resolveName").resolveName(name);
	}
	async sendTransaction(tx) {
		const provider = checkProvider(this, "sendTransaction");
		const pop = await this.populateTransaction(tx);
		delete pop.from;
		const txObj = Transaction.from(pop);
		return await provider.broadcastTransaction(await this.signTransaction(txObj));
	}
	authorize(authorization) {
		assert(false, "authorization not implemented for this signer", "UNSUPPORTED_OPERATION", { operation: "authorize" });
	}
};
/**
*  A **VoidSigner** is a class designed to allow an address to be used
*  in any API which accepts a Signer, but for which there are no
*  credentials available to perform any actual signing.
*
*  This for example allow impersonating an account for the purpose of
*  static calls or estimating gas, but does not allow sending transactions.
*/
var VoidSigner = class VoidSigner extends AbstractSigner {
	/**
	*  The signer address.
	*/
	address;
	/**
	*  Creates a new **VoidSigner** with %%address%% attached to
	*  %%provider%%.
	*/
	constructor(address, provider) {
		super(provider);
		defineProperties(this, { address });
	}
	async getAddress() {
		return this.address;
	}
	connect(provider) {
		return new VoidSigner(this.address, provider);
	}
	#throwUnsupported(suffix, operation) {
		assert(false, `VoidSigner cannot sign ${suffix}`, "UNSUPPORTED_OPERATION", { operation });
	}
	async signTransaction(tx) {
		this.#throwUnsupported("transactions", "signTransaction");
	}
	async signMessage(message) {
		this.#throwUnsupported("messages", "signMessage");
	}
	async signTypedData(domain, types, value) {
		this.#throwUnsupported("typed-data", "signTypedData");
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/base-wallet.js
/**
*  The **BaseWallet** is a stream-lined implementation of a
*  [[Signer]] that operates with a private key.
*
*  It is preferred to use the [[Wallet]] class, as it offers
*  additional functionality and simplifies loading a variety
*  of JSON formats, Mnemonic Phrases, etc.
*
*  This class may be of use for those attempting to implement
*  a minimal Signer.
*/
var BaseWallet = class BaseWallet extends AbstractSigner {
	/**
	*  The wallet address.
	*/
	address;
	#signingKey;
	/**
	*  Creates a new BaseWallet for %%privateKey%%, optionally
	*  connected to %%provider%%.
	*
	*  If %%provider%% is not specified, only offline methods can
	*  be used.
	*/
	constructor(privateKey, provider) {
		super(provider);
		assertArgument(privateKey && typeof privateKey.sign === "function", "invalid private key", "privateKey", "[ REDACTED ]");
		this.#signingKey = privateKey;
		const address = computeAddress(this.signingKey.publicKey);
		defineProperties(this, { address });
	}
	/**
	*  The [[SigningKey]] used for signing payloads.
	*/
	get signingKey() {
		return this.#signingKey;
	}
	/**
	*  The private key for this wallet.
	*/
	get privateKey() {
		return this.signingKey.privateKey;
	}
	async getAddress() {
		return this.address;
	}
	connect(provider) {
		return new BaseWallet(this.#signingKey, provider);
	}
	async signTransaction(tx) {
		tx = copyRequest(tx);
		const { to, from } = await resolveProperties({
			to: tx.to ? resolveAddress(tx.to, this) : void 0,
			from: tx.from ? resolveAddress(tx.from, this) : void 0
		});
		if (to != null) tx.to = to;
		if (from != null) tx.from = from;
		if (tx.from != null) {
			assertArgument(getAddress(tx.from) === this.address, "transaction from address mismatch", "tx.from", tx.from);
			delete tx.from;
		}
		const btx = Transaction.from(tx);
		btx.signature = this.signingKey.sign(btx.unsignedHash);
		return btx.serialized;
	}
	async signMessage(message) {
		return this.signMessageSync(message);
	}
	/**
	*  Returns the signature for %%message%% signed with this wallet.
	*/
	signMessageSync(message) {
		return this.signingKey.sign(hashMessage(message)).serialized;
	}
	/**
	*  Returns the Authorization for %%auth%%.
	*/
	authorizeSync(auth) {
		assertArgument(typeof auth.address === "string", "invalid address for authorizeSync", "auth.address", auth);
		const signature = this.signingKey.sign(hashAuthorization(auth));
		return Object.assign({}, {
			address: getAddress(auth.address),
			nonce: getBigInt(auth.nonce || 0),
			chainId: getBigInt(auth.chainId || 0)
		}, { signature });
	}
	/**
	*  Resolves to the Authorization for %%auth%%.
	*/
	async authorize(auth) {
		auth = Object.assign({}, auth, { address: await resolveAddress(auth.address, this) });
		return this.authorizeSync(await this.populateAuthorization(auth));
	}
	async signTypedData(domain, types, value) {
		const populated = await TypedDataEncoder.resolveNames(domain, types, value, async (name) => {
			assert(this.provider != null, "cannot resolve ENS names without a provider", "UNSUPPORTED_OPERATION", {
				operation: "resolveName",
				info: { name }
			});
			const address = await this.provider.resolveName(name);
			assert(address != null, "unconfigured ENS name", "UNCONFIGURED_NAME", { value: name });
			return address;
		});
		return this.signingKey.sign(TypedDataEncoder.hash(populated.domain, types, populated.value)).serialized;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wordlists/decode-owl.js
const subsChrs = " !#$%&'()*+,-./<=>?@[]^_`{|}~";
const Word = /^[a-z]*$/i;
function unfold(words, sep) {
	let initial = 97;
	return words.reduce((accum, word) => {
		if (word === sep) initial++;
		else if (word.match(Word)) accum.push(String.fromCharCode(initial) + word);
		else {
			initial = 97;
			accum.push(word);
		}
		return accum;
	}, []);
}
/**
*  @_ignore
*/
function decode(data, subs) {
	for (let i = 28; i >= 0; i--) data = data.split(subsChrs[i]).join(subs.substring(2 * i, 2 * i + 2));
	const clumps = [];
	const leftover = data.replace(/(:|([0-9])|([A-Z][a-z]*))/g, (all, item, semi, word) => {
		if (semi) for (let i = parseInt(semi); i >= 0; i--) clumps.push(";");
		else clumps.push(item.toLowerCase());
		return "";
	});
	/* c8 ignore start */
	if (leftover) throw new Error(`leftovers: ${JSON.stringify(leftover)}`);
	/* c8 ignore stop */
	return unfold(unfold(clumps, ";"), ":");
}
/**
*  @_ignore
*/
function decodeOwl(data) {
	assertArgument(data[0] === "0", "unsupported auwl data", "data", data);
	return decode(data.substring(59), data.substring(1, 59));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wordlists/wordlist.js
/**
*  A Wordlist represents a collection of language-specific
*  words used to encode and devoce [[link-bip-39]] encoded data
*  by mapping words to 11-bit values and vice versa.
*/
var Wordlist = class {
	locale;
	/**
	*  Creates a new Wordlist instance.
	*
	*  Sub-classes MUST call this if they provide their own constructor,
	*  passing in the locale string of the language.
	*
	*  Generally there is no need to create instances of a Wordlist,
	*  since each language-specific Wordlist creates an instance and
	*  there is no state kept internally, so they are safe to share.
	*/
	constructor(locale) {
		defineProperties(this, { locale });
	}
	/**
	*  Sub-classes may override this to provide a language-specific
	*  method for spliting %%phrase%% into individual words.
	*
	*  By default, %%phrase%% is split using any sequences of
	*  white-space as defined by regular expressions (i.e. ``/\s+/``).
	*/
	split(phrase) {
		return phrase.toLowerCase().split(/\s+/g);
	}
	/**
	*  Sub-classes may override this to provider a language-specific
	*  method for joining %%words%% into a phrase.
	*
	*  By default, %%words%% are joined by a single space.
	*/
	join(words) {
		return words.join(" ");
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wordlists/wordlist-owl.js
/**
*  An OWL format Wordlist is an encoding method that exploits
*  the general locality of alphabetically sorted words to
*  achieve a simple but effective means of compression.
*
*  This class is generally not useful to most developers as
*  it is used mainly internally to keep Wordlists for languages
*  based on ASCII-7 small.
*
*  If necessary, there are tools within the ``generation/`` folder
*  to create the necessary data.
*/
var WordlistOwl = class extends Wordlist {
	#data;
	#checksum;
	/**
	*  Creates a new Wordlist for %%locale%% using the OWL %%data%%
	*  and validated against the %%checksum%%.
	*/
	constructor(locale, data, checksum) {
		super(locale);
		this.#data = data;
		this.#checksum = checksum;
		this.#words = null;
	}
	/**
	*  The OWL-encoded data.
	*/
	get _data() {
		return this.#data;
	}
	/**
	*  Decode all the words for the wordlist.
	*/
	_decodeWords() {
		return decodeOwl(this.#data);
	}
	#words;
	#loadWords() {
		if (this.#words == null) {
			const words = this._decodeWords();
			/* c8 ignore start */
			if (id(words.join("\n") + "\n") !== this.#checksum) throw new Error(`BIP39 Wordlist for ${this.locale} FAILED`);
			/* c8 ignore stop */
			this.#words = words;
		}
		return this.#words;
	}
	getWord(index) {
		const words = this.#loadWords();
		assertArgument(index >= 0 && index < words.length, `invalid word index: ${index}`, "index", index);
		return words[index];
	}
	getWordIndex(word) {
		return this.#loadWords().indexOf(word);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wordlists/lang-en.js
const words = "0erleonalorenseinceregesticitStanvetearctssi#ch2Athck&tneLl0And#Il.yLeOutO=S|S%b/ra@SurdU'0Ce[Cid|CountCu'Hie=IdOu,-Qui*Ro[TT]T%T*[Tu$0AptDD-tD*[Ju,M.UltV<)Vi)0Rob-0FairF%dRaid0A(EEntRee0Ead0MRRp%tS!_rmBumCoholErtI&LLeyLowMo,O}PhaReadySoT Ways0A>urAz(gOngOuntU'd0Aly,Ch%Ci|G G!GryIm$K!Noun)Nu$O` Sw T&naTiqueXietyY1ArtOlogyPe?P!Pro=Ril1ChCt-EaEnaGueMMedM%MyOundR<+Re,Ri=RowTTefa@Ti,Tw%k0KPe@SaultSetSi,SumeThma0H!>OmTa{T&dT.udeTra@0Ct]D.Gu,NtTh%ToTumn0Era+OcadoOid0AkeA*AyEsomeFulKw?d0Is:ByChel%C#D+GL<)Lc#y~MbooN<aNn RRelyRga(R*lSeS-SketTt!3A^AnAutyCau'ComeEfF%eG(Ha=H(dLie=LowLtN^Nef./TrayTt Twe&Y#d3Cyc!DKeNdOlogyRdR`Tt _{AdeAmeAnketA,EakE[IndOodO[omOu'UeUrUsh_rdAtDyIlMbNeNusOkO,Rd R(gRrowSsTtomUn)XY_{etA(AndA[A=EadEezeI{Id+IefIghtIngIskOccoliOk&OnzeOomO` OwnUsh2Bb!DdyD+tFf$oIldLbLkL!tNd!Nk Rd&Rg R,SS(e[SyTt Y Zz:Bba+B(B!CtusGeKe~LmM aMpNN$N)lNdyNn#NoeNvasNy#Pab!P.$Pta(RRb#RdRgoRpetRryRtSeShS(o/!Su$TT$ogT^Teg%yTt!UghtU'Ut]Ve3Il(gL yM|NsusNturyRe$Rta(_irAlkAmp]An+AosApt Ar+A'AtEapE{Ee'EfErryE,I{&IefIldIm}yOi)Oo'R#-U{!UnkUrn0G?Nnam#Rc!Tiz&TyVil_imApArifyAwAyE<ErkEv I{I|IffImbIn-IpO{OgO'O`OudOwnUbUmpU, Ut^_^A,C#utDeFfeeIlInL!@L%LumnMb(eMeMf%tM-Mm#Mp<yNc tNdu@NfirmNg*[N}@Nsid NtrolNv()OkOlPp PyR$ReRnR*@/Tt#U^UntryUp!Ur'Us(V Yo>_{Ad!AftAmA}AshAt AwlAzyEamEd.EekEwI{etImeIspIt-OpO[Ou^OwdUci$UelUi'Umb!Un^UshYY,$2BeLtu*PPbo?dRiousRr|Rta(R=Sh]/omTe3C!:DMa+MpN)Ng R(gShUght WnY3AlBa>BrisCadeCemb CideCl(eC%a>C*a'ErF&'F(eFyG*eLayLiv M<dMi'Ni$Nti,NyP?tP&dPos.P`PutyRi=ScribeS tSignSkSpair/royTailTe@VelopVi)Vo>3AgramAlAm#dAryCeE'lEtFf G.$Gn.yLemmaNn NosaurRe@RtSag*eScov Sea'ShSmi[S%d Splay/<)V tVideV%)Zzy5Ct%Cum|G~Lph(Ma(Na>NkeyN%OrSeUb!Ve_ftAg#AmaA,-AwEamE[IftIllInkIpI=OpUmY2CkMbNeR(g/T^Ty1Arf1Nam-:G G!RlyRnR`Sily/Sy1HoOlogyOnomy0GeItUca>1F%t0G1GhtTh 2BowD E@r-Eg<tEm|Eph<tEvat%I>Se0B?kBodyBra)Er+Ot]PloyPow Pty0Ab!A@DD![D%'EmyErgyF%)Ga+G(eH<)JoyLi,OughR-hRollSu*T Ti*TryVelope1Isode0U$Uip0AA'OdeOs]R%Upt0CapeSayS&)Ta>0Ern$H-s1Id&)IlOkeOl=1A@Amp!Ce[Ch<+C.eCludeCu'Ecu>Erci'Hau,Hib.I!I,ItOt-P<dPe@Pi*Pla(Po'P*[T&dTra0EEbrow:Br-CeCultyDeIntI`~L'MeMilyMousNNcyNtasyRmSh]TT$Th TigueUltV%.e3Atu*Bru?yD $EEdElMa!N)/iv$T^V W3B Ct]EldGu*LeLmLt N$NdNeNg NishReRmR,Sc$ShTT}[X_gAmeAshAtAv%EeIghtIpOatO{O%Ow UidUshY_mCusGIlLd~owOdOtR)Re,R+tRkRtu}RumRw?dSsil/ UndX_gi!AmeEqu|EshI&dIn+OgOntO,OwnOz&U.2ElNNnyRna)RyTu*:D+tInLaxy~ yMePRa+Rba+Rd&Rl-Rm|SSpTeTh U+Ze3N $NiusN*Nt!Nu(e/u*2O,0AntFtGg!Ng RaffeRlVe_dAn)A*A[IdeImp'ObeOomOryO=OwUe_tDde[LdOdO'RillaSpelSsipV nWn_bA)A(AntApeA[Av.yEatE&IdIefItOc yOupOwUnt_rdE[IdeIltIt?N3M:B.IrLfMm M, NdPpyRb%RdRshR=,TVeWkZ?d3AdAl`ArtAvyD+hogIght~oLmetLpNRo3Dd&Gh~NtPRe/%y5BbyCkeyLdLeLiday~owMeNeyOdPeRnRr%R'Sp.$/TelUrV 5BGeM<Mb!M%Nd*dNgryNtRd!RryRtSb<d3Brid:1EOn0EaEntifyLe2N%e4LLeg$L}[0A+Ita>M&'Mu}Pa@Po'Pro=Pul'0ChCludeComeC*a'DexD-a>Do%Du,ryF<tFl-tF%mHa!H .Iti$Je@JuryMa>N Noc|PutQuiryS<eSe@SideSpi*/$lTa@T e,ToVe,V.eVol=3On0L<dOla>Sue0Em1Ory:CketGu?RZz3AlousAns~yWel9BInKeUr}yY5D+I)MpNg!Ni%Nk/:Ng?oo3EnEpT^upY3CkDD}yNdNgdomSsTT^&TeTt&Wi4EeIfeO{Ow:BBelB%Dd DyKeMpNgua+PtopR+T T(UghUndryVaWWnWsu.Y Zy3Ad AfArnA=Ctu*FtGG$G&dIsu*M#NdNg`NsOp?dSs#Tt Vel3ArB tyBr?yC&'FeFtGhtKeMbM.NkOnQuid/Tt!VeZ?d5AdAnB, C$CkG-NelyNgOpTt yUdUn+VeY$5CkyGga+Mb N?N^Xury3R-s:Ch(eDG-G}tIdIlInJ%KeMm$NNa+Nda>NgoNs]Nu$P!Rb!R^Rg(R(eRketRria+SkSs/ T^T i$ThTrixTt XimumZe3AdowAnAsu*AtCh<-D$DiaLodyLtMb M%yNt]NuRcyR+R.RryShSsa+T$Thod3Dd!DnightLk~]M-NdNimumN%Nu>Rac!Rr%S ySs/akeXXedXtu*5Bi!DelDifyMM|N.%NkeyN, N`OnR$ReRn(gSqu.oTh T]T%Unta(U'VeVie5ChFf(LeLtiplySc!SeumShroomS-/Tu$3Self/ yTh:I=MePk(Rrow/yT]Tu*3ArCkEdGati=G!@I` PhewR=/TTw%kUtr$V WsXt3CeGht5B!I'M(eeOd!Rm$R`SeTab!TeTh(gTi)VelW5C!?Mb R'T:K0EyJe@Li+Scu*S =Ta(Vious0CurE<Tob 0Or1FF Fi)T&2L1Ay0DI=Ymp-0It0CeEI#L(eLy1EnEraIn]Po'T]1An+B.Ch?dD D(?yG<I|Ig($Ph<0Tr-h0H 0Tdo%T TputTside0AlEnEr0NN 0Yg&0/ 0O}:CtDd!GeIrLa)LmNdaNelN-N` P RadeR|RkRrotRtySsT^ThTi|TrolTt nU'VeYm|3A)AnutArAs<tL-<NN$tyNcilOp!Pp Rfe@Rm.Rs#T2O}OtoRa'Ys-$0AnoCn-Ctu*E)GGe#~LotNkO} Pe/olT^Zza_)A}tA,-A>AyEa'Ed+U{UgUn+2EmEtIntL?LeLi)NdNyOlPul?Rt]S.]Ssib!/TatoTt yV tyWd W _@i)Ai'Ed-tEf Epa*Es|EttyEv|I)IdeIm?yIntI%.yIs#Iva>IzeOb!mO)[Odu)Of.OgramOje@Omo>OofOp tyOsp O>@OudOvide2Bl-Dd(g~LpL'Mpk(N^PilPpyR^a'R.yRpo'R'ShTZz!3Ramid:99Al.yAntumArt E,]I{ItIzO>:Bb.Cco#CeCkD?DioIlInI'~yMpN^NdomN+PidReTeTh V&WZ%3AdyAlAs#BelBuildC$lCei=CipeC%dCyc!Du)F!@F%mFu'G]G*tGul?Je@LaxLea'LiefLyMa(Memb M(dMo=Nd NewNtOp&PairPeatPla)P%tQui*ScueSemb!Si,Sour)Sp#'SultTi*T*atTurnUn]Ve$ViewW?d2Y`m0BBb#CeChDeD+F!GhtGidNgOtPp!SkTu$V$V 5AdA,BotBu,CketM<)OfOkieOmSeTa>UghUndU>Y$5Bb DeGLeNNwayR$:DDd!D}[FeIlLadLm#L#LtLu>MeMp!NdTisfyToshiU)Usa+VeY1A!AnA*Att E}HemeHoolI&)I[%sOrp]OutRapRe&RiptRub1AAr^As#AtC#dC*tCt]Cur.yEdEkGm|Le@~M(?Ni%N'Nt&)RiesRvi)Ss]Tt!TupV&_dowAftAllowA*EdEllEriffIeldIftI}IpIv O{OeOotOpOrtOuld O=RimpRugUff!Y0Bl(gCkDeE+GhtGnL|Lk~yLv Mil?Mp!N)NgR&/ Tua>XZe1A>Et^IIllInIrtUll0AbAmEepEnd I)IdeIghtImOg<OtOwUsh0AllArtI!OkeOo`0A{AkeApIffOw0ApCc Ci$CkDaFtL?Ldi LidLut]L=Me#eNgOnRryRtUlUndUpUr)U`0A)A*Ati$AwnEakEci$EedEllEndH eI)Id IkeInIr.L.OilOns%O#OrtOtRayReadR(gY0Ua*UeezeUir*l_b!AdiumAffA+AirsAmpAndArtA>AyEakEelEmEpE*oI{IllIngO{Oma^O}OolOryO=Ra>gyReetRikeR#gRugg!Ud|UffUmb!Y!0Bje@Bm.BwayC)[ChDd&Ff G?G+,ItMm NNnyN'tP PplyP*meReRfa)R+Rpri'RroundR=ySpe@/a(1AllowAmpApArmE?EetIftImIngIt^Ord1MbolMptomRup/em:B!Ck!GIlL|LkNkPeR+tSk/eTtooXi3A^Am~NN<tNnisNtRm/Xt_nkAtEmeEnE%yE*EyIngIsOughtReeRi=RowUmbUnd 0CketDeG LtMb MeNyPRedSsueT!5A,BaccoDayDdl EGe` I!tK&MatoM%rowNeNgueNightOlO`PP-Pp!R^RnadoRtoi'SsT$Uri,W?dW WnY_{AdeAff-Ag-A(Ansf ApAshA=lAyEatEeEndI$IbeI{Igg ImIpOphyOub!U{UeUlyUmpetU,U`Y2BeIt]Mb!NaN}lRkeyRnRt!1El=EntyI)InI,O1PeP-$:5Ly5B*lla0Ab!Awa*C!Cov D DoFairFoldHappyIf%mIqueItIv 'KnownLo{TilUsu$Veil1Da>GradeHoldOnP Set1B<Ge0A+EEdEfulE![U$0Il.y:C<tCuumGueLidL!yL=NNishP%Rious/Ult3H-!L=tNd%Ntu*NueRbRifyRs]RyS'lT <3Ab!Br<tCiousCt%yDeoEw~a+Nta+Ol(Rtu$RusSaS.Su$T$Vid5C$I)IdLc<oLumeTeYa+:GeG#ItLk~LnutNtRfa*RmRri%ShSp/eT VeY3Al`Ap#ArA'lA` BDd(gEk&dIrdLcome/T_!AtEatEelEnE*IpIsp 0DeD`FeLd~NNdowNeNgNkNn Nt ReSdomSeShT}[5LfM<Nd OdOlRdRkRldRryR`_pE{E,!I,I>Ong::Rd3Ar~ow9UUngU`:3BraRo9NeO";
const checksum = "0x3c8acc1e7b08d8e76f9fda015ef48dc8c710a73cb7e0f77b2c18a9b5a7adde60";
let wordlist = null;
/**
*  The [[link-bip39-en]] for [mnemonic phrases](link-bip-39).
*
*  @_docloc: api/wordlists
*/
var LangEn = class LangEn extends WordlistOwl {
	/**
	*  Creates a new instance of the English language Wordlist.
	*
	*  This should be unnecessary most of the time as the exported
	*  [[langEn]] should suffice.
	*
	*  @_ignore:
	*/
	constructor() {
		super("en", words, checksum);
	}
	/**
	*  Returns a singleton instance of a ``LangEn``, creating it
	*  if this is the first time being called.
	*/
	static wordlist() {
		if (wordlist == null) wordlist = new LangEn();
		return wordlist;
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/mnemonic.js
function getUpperMask(bits) {
	return (1 << bits) - 1 << 8 - bits & 255;
}
function getLowerMask(bits) {
	return (1 << bits) - 1 & 255;
}
function mnemonicToEntropy(mnemonic, wordlist) {
	assertNormalize("NFKD");
	if (wordlist == null) wordlist = LangEn.wordlist();
	const words = wordlist.split(mnemonic);
	assertArgument(words.length % 3 === 0 && words.length >= 12 && words.length <= 24, "invalid mnemonic length", "mnemonic", "[ REDACTED ]");
	const entropy = new Uint8Array(Math.ceil(11 * words.length / 8));
	let offset = 0;
	for (let i = 0; i < words.length; i++) {
		let index = wordlist.getWordIndex(words[i].normalize("NFKD"));
		assertArgument(index >= 0, `invalid mnemonic word at index ${i}`, "mnemonic", "[ REDACTED ]");
		for (let bit = 0; bit < 11; bit++) {
			if (index & 1 << 10 - bit) entropy[offset >> 3] |= 1 << 7 - offset % 8;
			offset++;
		}
	}
	const entropyBits = 32 * words.length / 3;
	const checksumMask = getUpperMask(words.length / 3);
	assertArgument((getBytes(sha256(entropy.slice(0, entropyBits / 8)))[0] & checksumMask) === (entropy[entropy.length - 1] & checksumMask), "invalid mnemonic checksum", "mnemonic", "[ REDACTED ]");
	return hexlify(entropy.slice(0, entropyBits / 8));
}
function entropyToMnemonic(entropy, wordlist) {
	assertArgument(entropy.length % 4 === 0 && entropy.length >= 16 && entropy.length <= 32, "invalid entropy size", "entropy", "[ REDACTED ]");
	if (wordlist == null) wordlist = LangEn.wordlist();
	const indices = [0];
	let remainingBits = 11;
	for (let i = 0; i < entropy.length; i++) if (remainingBits > 8) {
		indices[indices.length - 1] <<= 8;
		indices[indices.length - 1] |= entropy[i];
		remainingBits -= 8;
	} else {
		indices[indices.length - 1] <<= remainingBits;
		indices[indices.length - 1] |= entropy[i] >> 8 - remainingBits;
		indices.push(entropy[i] & getLowerMask(8 - remainingBits));
		remainingBits += 3;
	}
	const checksumBits = entropy.length / 4;
	const checksum = parseInt(sha256(entropy).substring(2, 4), 16) & getUpperMask(checksumBits);
	indices[indices.length - 1] <<= checksumBits;
	indices[indices.length - 1] |= checksum >> 8 - checksumBits;
	return wordlist.join(indices.map((index) => wordlist.getWord(index)));
}
const _guard$1 = {};
/**
*  A **Mnemonic** wraps all properties required to compute [[link-bip-39]]
*  seeds and convert between phrases and entropy.
*/
var Mnemonic = class Mnemonic {
	/**
	*  The mnemonic phrase of 12, 15, 18, 21 or 24 words.
	*
	*  Use the [[wordlist]] ``split`` method to get the individual words.
	*/
	phrase;
	/**
	*  The password used for this mnemonic. If no password is used this
	*  is the empty string (i.e. ``""``) as per the specification.
	*/
	password;
	/**
	*  The wordlist for this mnemonic.
	*/
	wordlist;
	/**
	*  The underlying entropy which the mnemonic encodes.
	*/
	entropy;
	/**
	*  @private
	*/
	constructor(guard, entropy, phrase, password, wordlist) {
		if (password == null) password = "";
		if (wordlist == null) wordlist = LangEn.wordlist();
		assertPrivate(guard, _guard$1, "Mnemonic");
		defineProperties(this, {
			phrase,
			password,
			wordlist,
			entropy
		});
	}
	/**
	*  Returns the seed for the mnemonic.
	*/
	computeSeed() {
		const salt = toUtf8Bytes("mnemonic" + this.password, "NFKD");
		return pbkdf2(toUtf8Bytes(this.phrase, "NFKD"), salt, 2048, 64, "sha512");
	}
	/**
	*  Creates a new Mnemonic for the %%phrase%%.
	*
	*  The default %%password%% is the empty string and the default
	*  wordlist is the [English wordlists](LangEn).
	*/
	static fromPhrase(phrase, password, wordlist) {
		const entropy = mnemonicToEntropy(phrase, wordlist);
		phrase = entropyToMnemonic(getBytes(entropy), wordlist);
		return new Mnemonic(_guard$1, entropy, phrase, password, wordlist);
	}
	/**
	*  Create a new **Mnemonic** from the %%entropy%%.
	*
	*  The default %%password%% is the empty string and the default
	*  wordlist is the [English wordlists](LangEn).
	*/
	static fromEntropy(_entropy, password, wordlist) {
		const entropy = getBytes(_entropy, "entropy");
		const phrase = entropyToMnemonic(entropy, wordlist);
		return new Mnemonic(_guard$1, hexlify(entropy), phrase, password, wordlist);
	}
	/**
	*  Returns the phrase for %%mnemonic%%.
	*/
	static entropyToPhrase(_entropy, wordlist) {
		return entropyToMnemonic(getBytes(_entropy, "entropy"), wordlist);
	}
	/**
	*  Returns the entropy for %%phrase%%.
	*/
	static phraseToEntropy(phrase, wordlist) {
		return mnemonicToEntropy(phrase, wordlist);
	}
	/**
	*  Returns true if %%phrase%% is a valid [[link-bip-39]] phrase.
	*
	*  This checks all the provided words belong to the %%wordlist%%,
	*  that the length is valid and the checksum is correct.
	*/
	static isValidMnemonic(phrase, wordlist) {
		try {
			mnemonicToEntropy(phrase, wordlist);
			return true;
		} catch (error) {}
		return false;
	}
};
// node_modules/.pnpm/aes-js@4.0.0-beta.5/node_modules/aes-js/lib.esm/aes.js
/*! MIT License. Copyright 2015-2022 Richard Moore <me@ricmoo.com>. See LICENSE.txt. */
var __classPrivateFieldGet$2 = (0, function(receiver, state, kind, f) {
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
	return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
});
var __classPrivateFieldSet$2 = (0, function(receiver, state, value, kind, f) {
	if (kind === "m") throw new TypeError("Private method is not writable");
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
	return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
});
var _AES_key;
var _AES_Kd;
var _AES_Ke;
const numberOfRounds = {
	16: 10,
	24: 12,
	32: 14
};
const rcon = [
	1,
	2,
	4,
	8,
	16,
	32,
	64,
	128,
	27,
	54,
	108,
	216,
	171,
	77,
	154,
	47,
	94,
	188,
	99,
	198,
	151,
	53,
	106,
	212,
	179,
	125,
	250,
	239,
	197,
	145
];
const S = [
	99,
	124,
	119,
	123,
	242,
	107,
	111,
	197,
	48,
	1,
	103,
	43,
	254,
	215,
	171,
	118,
	202,
	130,
	201,
	125,
	250,
	89,
	71,
	240,
	173,
	212,
	162,
	175,
	156,
	164,
	114,
	192,
	183,
	253,
	147,
	38,
	54,
	63,
	247,
	204,
	52,
	165,
	229,
	241,
	113,
	216,
	49,
	21,
	4,
	199,
	35,
	195,
	24,
	150,
	5,
	154,
	7,
	18,
	128,
	226,
	235,
	39,
	178,
	117,
	9,
	131,
	44,
	26,
	27,
	110,
	90,
	160,
	82,
	59,
	214,
	179,
	41,
	227,
	47,
	132,
	83,
	209,
	0,
	237,
	32,
	252,
	177,
	91,
	106,
	203,
	190,
	57,
	74,
	76,
	88,
	207,
	208,
	239,
	170,
	251,
	67,
	77,
	51,
	133,
	69,
	249,
	2,
	127,
	80,
	60,
	159,
	168,
	81,
	163,
	64,
	143,
	146,
	157,
	56,
	245,
	188,
	182,
	218,
	33,
	16,
	255,
	243,
	210,
	205,
	12,
	19,
	236,
	95,
	151,
	68,
	23,
	196,
	167,
	126,
	61,
	100,
	93,
	25,
	115,
	96,
	129,
	79,
	220,
	34,
	42,
	144,
	136,
	70,
	238,
	184,
	20,
	222,
	94,
	11,
	219,
	224,
	50,
	58,
	10,
	73,
	6,
	36,
	92,
	194,
	211,
	172,
	98,
	145,
	149,
	228,
	121,
	231,
	200,
	55,
	109,
	141,
	213,
	78,
	169,
	108,
	86,
	244,
	234,
	101,
	122,
	174,
	8,
	186,
	120,
	37,
	46,
	28,
	166,
	180,
	198,
	232,
	221,
	116,
	31,
	75,
	189,
	139,
	138,
	112,
	62,
	181,
	102,
	72,
	3,
	246,
	14,
	97,
	53,
	87,
	185,
	134,
	193,
	29,
	158,
	225,
	248,
	152,
	17,
	105,
	217,
	142,
	148,
	155,
	30,
	135,
	233,
	206,
	85,
	40,
	223,
	140,
	161,
	137,
	13,
	191,
	230,
	66,
	104,
	65,
	153,
	45,
	15,
	176,
	84,
	187,
	22
];
const Si = [
	82,
	9,
	106,
	213,
	48,
	54,
	165,
	56,
	191,
	64,
	163,
	158,
	129,
	243,
	215,
	251,
	124,
	227,
	57,
	130,
	155,
	47,
	255,
	135,
	52,
	142,
	67,
	68,
	196,
	222,
	233,
	203,
	84,
	123,
	148,
	50,
	166,
	194,
	35,
	61,
	238,
	76,
	149,
	11,
	66,
	250,
	195,
	78,
	8,
	46,
	161,
	102,
	40,
	217,
	36,
	178,
	118,
	91,
	162,
	73,
	109,
	139,
	209,
	37,
	114,
	248,
	246,
	100,
	134,
	104,
	152,
	22,
	212,
	164,
	92,
	204,
	93,
	101,
	182,
	146,
	108,
	112,
	72,
	80,
	253,
	237,
	185,
	218,
	94,
	21,
	70,
	87,
	167,
	141,
	157,
	132,
	144,
	216,
	171,
	0,
	140,
	188,
	211,
	10,
	247,
	228,
	88,
	5,
	184,
	179,
	69,
	6,
	208,
	44,
	30,
	143,
	202,
	63,
	15,
	2,
	193,
	175,
	189,
	3,
	1,
	19,
	138,
	107,
	58,
	145,
	17,
	65,
	79,
	103,
	220,
	234,
	151,
	242,
	207,
	206,
	240,
	180,
	230,
	115,
	150,
	172,
	116,
	34,
	231,
	173,
	53,
	133,
	226,
	249,
	55,
	232,
	28,
	117,
	223,
	110,
	71,
	241,
	26,
	113,
	29,
	41,
	197,
	137,
	111,
	183,
	98,
	14,
	170,
	24,
	190,
	27,
	252,
	86,
	62,
	75,
	198,
	210,
	121,
	32,
	154,
	219,
	192,
	254,
	120,
	205,
	90,
	244,
	31,
	221,
	168,
	51,
	136,
	7,
	199,
	49,
	177,
	18,
	16,
	89,
	39,
	128,
	236,
	95,
	96,
	81,
	127,
	169,
	25,
	181,
	74,
	13,
	45,
	229,
	122,
	159,
	147,
	201,
	156,
	239,
	160,
	224,
	59,
	77,
	174,
	42,
	245,
	176,
	200,
	235,
	187,
	60,
	131,
	83,
	153,
	97,
	23,
	43,
	4,
	126,
	186,
	119,
	214,
	38,
	225,
	105,
	20,
	99,
	85,
	33,
	12,
	125
];
const T1 = [
	0xc66363a5,
	0xf87c7c84,
	0xee777799,
	0xf67b7b8d,
	0xfff2f20d,
	0xd66b6bbd,
	0xde6f6fb1,
	0x91c5c554,
	0x60303050,
	33620227,
	0xce6767a9,
	0x562b2b7d,
	0xe7fefe19,
	0xb5d7d762,
	0x4dababe6,
	0xec76769a,
	0x8fcaca45,
	528646813,
	0x89c9c940,
	0xfa7d7d87,
	0xeffafa15,
	0xb25959eb,
	0x8e4747c9,
	0xfbf0f00b,
	0x41adadec,
	0xb3d4d467,
	0x5fa2a2fd,
	0x45afafea,
	597466303,
	0x53a4a4f7,
	0xe4727296,
	0x9bc0c05b,
	0x75b7b7c2,
	0xe1fdfd1c,
	0x3d9393ae,
	0x4c26266a,
	0x6c36365a,
	0x7e3f3f41,
	0xf5f7f702,
	0x83cccc4f,
	0x6834345c,
	0x51a5a5f4,
	0xd1e5e534,
	0xf9f1f108,
	0xe2717193,
	0xabd8d873,
	0x62313153,
	706024767,
	0x804040c,
	0x95c7c752,
	0x46232365,
	0x9dc3c35e,
	806885416,
	932615841,
	0xa05050f,
	798661301,
	0xe070709,
	605164086,
	461406363,
	0xdfe2e23d,
	0xcdebeb26,
	0x4e272769,
	0x7fb2b2cd,
	0xea75759f,
	302582043,
	495158174,
	0x582c2c74,
	874125870,
	907746093,
	0xdc6e6eb2,
	0xb45a5aee,
	0x5ba0a0fb,
	0xa45252f6,
	0x763b3b4d,
	0xb7d6d661,
	0x7db3b3ce,
	0x5229297b,
	0xdde3e33e,
	0x5e2f2f71,
	327451799,
	0xa65353f5,
	0xb9d1d168,
	0,
	0xc1eded2c,
	0x40202060,
	0xe3fcfc1f,
	0x79b1b1c8,
	0xb65b5bed,
	0xd46a6abe,
	0x8dcbcb46,
	0x67bebed9,
	0x7239394b,
	0x944a4ade,
	0x984c4cd4,
	0xb05858e8,
	0x85cfcf4a,
	0xbbd0d06b,
	0xc5efef2a,
	0x4faaaae5,
	0xedfbfb16,
	0x864343c5,
	0x9a4d4dd7,
	0x66333355,
	293963156,
	0x8a4545cf,
	0xe9f9f910,
	67240454,
	0xfe7f7f81,
	0xa05050f0,
	0x783c3c44,
	631218106,
	0x4ba8a8e3,
	0xa25151f3,
	0x5da3a3fe,
	0x804040c0,
	93294474,
	0x3f9292ad,
	563977660,
	0x70383848,
	0xf1f5f504,
	0x63bcbcdf,
	0x77b6b6c1,
	0xafdada75,
	0x42212163,
	537923632,
	0xe5ffff1a,
	0xfdf3f30e,
	0xbfd2d26d,
	0x81cdcd4c,
	403442708,
	638784309,
	0xc3ecec2f,
	0xbe5f5fe1,
	899127202,
	0x884444cc,
	773265209,
	0x93c4c457,
	0x55a7a7f2,
	0xfc7e7e82,
	0x7a3d3d47,
	0xc86464ac,
	0xba5d5de7,
	840505643,
	0xe6737395,
	0xc06060a0,
	427917720,
	0x9e4f4fd1,
	0xa3dcdc7f,
	0x44222266,
	0x542a2a7e,
	999329963,
	0xb888883,
	0x8c4646ca,
	0xc7eeee29,
	0x6bb8b8d3,
	672404540,
	0xa7dede79,
	0xbc5e5ee2,
	369822493,
	0xaddbdb76,
	0xdbe0e03b,
	0x64323256,
	0x743a3a4e,
	336202270,
	0x924949db,
	0xc06060a,
	0x4824246c,
	0xb85c5ce4,
	0x9fc2c25d,
	0xbdd3d36e,
	0x43acacef,
	0xc46262a6,
	965841320,
	831886756,
	0xd3e4e437,
	0xf279798b,
	0xd5e7e732,
	0x8bc8c843,
	0x6e373759,
	0xda6d6db7,
	26054028,
	0xb1d5d564,
	0x9c4e4ed2,
	0x49a9a9e0,
	0xd86c6cb4,
	0xac5656fa,
	0xf3f4f407,
	0xcfeaea25,
	0xca6565af,
	0xf47a7a8e,
	0x47aeaee9,
	268961816,
	0x6fbabad5,
	0xf0787888,
	0x4a25256f,
	0x5c2e2e72,
	941366308,
	0x57a6a6f1,
	0x73b4b4c7,
	0x97c6c651,
	0xcbe8e823,
	0xa1dddd7c,
	0xe874749c,
	0x3e1f1f21,
	0x964b4bdd,
	0x61bdbddc,
	0xd8b8b86,
	0xf8a8a85,
	0xe0707090,
	0x7c3e3e42,
	0x71b5b5c4,
	0xcc6666aa,
	0x904848d8,
	0x6030305,
	0xf7f6f601,
	470683154,
	0xc26161a3,
	0x6a35355f,
	0xae5757f9,
	0x69b9b9d0,
	394692241,
	0x99c1c158,
	974986535,
	664706745,
	0xd9e1e138,
	0xebf8f813,
	731420851,
	571543859,
	0xd26969bb,
	0xa9d9d970,
	0x78e8e89,
	865375399,
	765172662,
	0x3c1e1e22,
	361203602,
	0xc9e9e920,
	0x87cece49,
	0xaa5555ff,
	0x50282878,
	0xa5dfdf7a,
	59542671,
	0x59a1a1f8,
	0x9898980,
	437062935,
	0x65bfbfda,
	0xd7e6e631,
	0x844242c6,
	0xd06868b8,
	0x824141c3,
	697932208,
	0x5a2d2d77,
	504303377,
	0x7bb0b0cb,
	0xa85454fc,
	0x6dbbbbd6,
	739644986
];
const T2 = [
	0xa5c66363,
	0x84f87c7c,
	0x99ee7777,
	0x8df67b7b,
	0xdfff2f2,
	0xbdd66b6b,
	0xb1de6f6f,
	0x5491c5c5,
	0x50603030,
	50462977,
	0xa9ce6767,
	0x7d562b2b,
	434634494,
	0x62b5d7d7,
	0xe64dabab,
	0x9aec7676,
	0x458fcaca,
	0x9d1f8282,
	0x4089c9c9,
	0x87fa7d7d,
	368048890,
	0xebb25959,
	0xc98e4747,
	0xbfbf0f0,
	0xec41adad,
	0x67b3d4d4,
	0xfd5fa2a2,
	0xea45afaf,
	0xbf239c9c,
	0xf753a4a4,
	0x96e47272,
	0x5b9bc0c0,
	0xc275b7b7,
	484572669,
	0xae3d9393,
	0x6a4c2626,
	0x5a6c3636,
	0x417e3f3f,
	49674231,
	0x4f83cccc,
	0x5c683434,
	0xf451a5a5,
	886171109,
	0x8f9f1f1,
	0x93e27171,
	0x73abd8d8,
	0x53623131,
	0x3f2a1515,
	0xc080404,
	0x5295c7c7,
	0x65462323,
	0x5e9dc3c3,
	674240536,
	0xa1379696,
	0xf0a0505,
	0xb52f9a9a,
	0x90e0707,
	908333586,
	0x9b1b8080,
	0x3ddfe2e2,
	651029483,
	0x694e2727,
	0xcd7fb2b2,
	0x9fea7575,
	454166793,
	0x9e1d8383,
	0x74582c2c,
	775166490,
	758520603,
	0xb2dc6e6e,
	0xeeb45a5a,
	0xfb5ba0a0,
	0xf6a45252,
	0x4d763b3b,
	0x61b7d6d6,
	0xce7db3b3,
	0x7b522929,
	0x3edde3e3,
	0x715e2f2f,
	0x97138484,
	0xf5a65353,
	0x68b9d1d1,
	0,
	750906861,
	0x60402020,
	535035132,
	0xc879b1b1,
	0xedb65b5b,
	0xbed46a6a,
	0x468dcbcb,
	0xd967bebe,
	0x4b723939,
	0xde944a4a,
	0xd4984c4c,
	0xe8b05858,
	0x4a85cfcf,
	0x6bbbd0d0,
	717615087,
	0xe54faaaa,
	384695291,
	0xc5864343,
	0xd79a4d4d,
	0x55663333,
	0x94118585,
	0xcf8a4545,
	283769337,
	0x6040202,
	0x81fe7f7f,
	0xf0a05050,
	0x44783c3c,
	0xba259f9f,
	0xe34ba8a8,
	0xf3a25151,
	0xfe5da3a3,
	0xc0804040,
	0x8a058f8f,
	0xad3f9292,
	0xbc219d9d,
	0x48703838,
	82966005,
	0xdf63bcbc,
	0xc177b6b6,
	0x75afdada,
	0x63422121,
	807407632,
	451280895,
	0xefdf3f3,
	0x6dbfd2d2,
	0x4c81cdcd,
	337120268,
	891687699,
	801369324,
	0xe1be5f5f,
	0xa2359797,
	0xcc884444,
	959321879,
	0x5793c4c4,
	0xf255a7a7,
	0x82fc7e7e,
	0x477a3d3d,
	0xacc86464,
	0xe7ba5d5d,
	724703513,
	0x95e67373,
	0xa0c06060,
	0x98198181,
	0xd19e4f4f,
	0x7fa3dcdc,
	0x66442222,
	0x7e542a2a,
	0xab3b9090,
	0x830b8888,
	0xca8c4646,
	700968686,
	0xd36bb8b8,
	0x3c281414,
	0x79a7dede,
	0xe2bc5e5e,
	487983883,
	0x76addbdb,
	0x3bdbe0e0,
	0x56643232,
	0x4e743a3a,
	504629770,
	0xdb924949,
	0xa0c0606,
	0x6c482424,
	0xe4b85c5c,
	0x5d9fc2c2,
	0x6ebdd3d3,
	0xef43acac,
	0xa6c46262,
	0xa8399191,
	0xa4319595,
	936633572,
	0x8bf27979,
	852879335,
	0x438bc8c8,
	0x596e3737,
	0xb7da6d6d,
	0x8c018d8d,
	0x64b1d5d5,
	0xd29c4e4e,
	0xe049a9a9,
	0xb4d86c6c,
	0xfaac5656,
	0x7f3f4f4,
	634383082,
	0xafca6565,
	0x8ef47a7a,
	0xe947aeae,
	403703816,
	0xd56fbaba,
	0x88f07878,
	0x6f4a2525,
	0x725c2e2e,
	607656988,
	0xf157a6a6,
	0xc773b4b4,
	0x5197c6c6,
	600565992,
	0x7ca1dddd,
	0x9ce87474,
	557719327,
	0xdd964b4b,
	0xdc61bdbd,
	0x860d8b8b,
	0x850f8a8a,
	0x90e07070,
	0x427c3e3e,
	0xc471b5b5,
	0xaacc6666,
	0xd8904848,
	84280067,
	33027830,
	303828494,
	0xa3c26161,
	0x5f6a3535,
	0xf9ae5757,
	0xd069b9b9,
	0x91178686,
	0x5899c1c1,
	658119965,
	0xb9279e9e,
	953803233,
	334231800,
	0xb32b9898,
	857870609,
	0xbbd26969,
	0x70a9d9d9,
	0x89078e8e,
	0xa7339494,
	0xb62d9b9b,
	574365214,
	0x92158787,
	550103529,
	0x4987cece,
	0xffaa5555,
	0x78502828,
	0x7aa5dfdf,
	0x8f038c8c,
	0xf859a1a1,
	0x80098989,
	387583245,
	0xda65bfbf,
	836232934,
	0xc6844242,
	0xb8d06868,
	0xc3824141,
	0xb0299999,
	0x775a2d2d,
	287182607,
	0xcb7bb0b0,
	0xfca85454,
	0xd66dbbbb,
	975967766
];
const T3 = [
	0x63a5c663,
	0x7c84f87c,
	0x7799ee77,
	0x7b8df67b,
	0xf20dfff2,
	0x6bbdd66b,
	0x6fb1de6f,
	0xc55491c5,
	810573872,
	16974337,
	0x67a9ce67,
	729634347,
	0xfe19e7fe,
	0xd762b5d7,
	0xabe64dab,
	0x769aec76,
	0xca458fca,
	0x829d1f82,
	0xc94089c9,
	0x7d87fa7d,
	0xfa15effa,
	0x59ebb259,
	0x47c98e47,
	0xf00bfbf0,
	0xadec41ad,
	0xd467b3d4,
	0xa2fd5fa2,
	0xafea45af,
	0x9cbf239c,
	0xa4f753a4,
	0x7296e472,
	0xc05b9bc0,
	0xb7c275b7,
	0xfd1ce1fd,
	0x93ae3d93,
	644500518,
	911895606,
	0x3f417e3f,
	0xf702f5f7,
	0xcc4f83cc,
	878471220,
	0xa5f451a5,
	0xe534d1e5,
	0xf108f9f1,
	0x7193e271,
	0xd873abd8,
	827548209,
	356461077,
	67897348,
	0xc75295c7,
	593839651,
	0xc35e9dc3,
	405286936,
	0x96a13796,
	84871685,
	0x9ab52f9a,
	0x7090e07,
	305538066,
	0x809b1b80,
	0xe23ddfe2,
	0xeb26cdeb,
	661212711,
	0xb2cd7fb2,
	0x759fea75,
	0x91b1209,
	0x839e1d83,
	745822252,
	439235610,
	455947803,
	0x6eb2dc6e,
	0x5aeeb45a,
	0xa0fb5ba0,
	0x52f6a452,
	994932283,
	0xd661b7d6,
	0xb3ce7db3,
	695947817,
	0xe33edde3,
	795958831,
	0x84971384,
	0x53f5a653,
	0xd168b9d1,
	0,
	0xed2cc1ed,
	543178784,
	0xfc1fe3fc,
	0xb1c879b1,
	0x5bedb65b,
	0x6abed46a,
	0xcb468dcb,
	0xbed967be,
	961245753,
	0x4ade944a,
	0x4cd4984c,
	0x58e8b058,
	0xcf4a85cf,
	0xd06bbbd0,
	0xef2ac5ef,
	0xaae54faa,
	0xfb16edfb,
	0x43c58643,
	0x4dd79a4d,
	861234739,
	0x85941185,
	0x45cf8a45,
	0xf910e9f9,
	33948674,
	0x7f81fe7f,
	0x50f0a050,
	0x3c44783c,
	0x9fba259f,
	0xa8e34ba8,
	0x51f3a251,
	0xa3fe5da3,
	0x40c08040,
	0x8f8a058f,
	0x92ad3f92,
	0x9dbc219d,
	944271416,
	0xf504f1f5,
	0xbcdf63bc,
	0xb6c177b6,
	0xda75afda,
	560153121,
	271589392,
	0xff1ae5ff,
	0xf30efdf3,
	0xd26dbfd2,
	0xcd4c81cd,
	0xc14180c,
	322250259,
	0xec2fc3ec,
	0x5fe1be5f,
	0x97a23597,
	0x44cc8844,
	389623319,
	0xc45793c4,
	0xa7f255a7,
	0x7e82fc7e,
	0x3d477a3d,
	0x64acc864,
	0x5de7ba5d,
	422261273,
	0x7395e673,
	0x60a0c060,
	0x81981981,
	0x4fd19e4f,
	0xdc7fa3dc,
	577127458,
	712922154,
	0x90ab3b90,
	0x88830b88,
	0x46ca8c46,
	0xee29c7ee,
	0xb8d36bb8,
	339486740,
	0xde79a7de,
	0x5ee2bc5e,
	0xb1d160b,
	0xdb76addb,
	0xe03bdbe0,
	844522546,
	978220090,
	0xa1e140a,
	0x49db9249,
	0x60a0c06,
	611076132,
	0x5ce4b85c,
	0xc25d9fc2,
	0xd36ebdd3,
	0xacef43ac,
	0x62a6c462,
	0x91a83991,
	0x95a43195,
	0xe437d3e4,
	0x798bf279,
	0xe732d5e7,
	0xc8438bc8,
	928607799,
	0x6db7da6d,
	0x8d8c018d,
	0xd564b1d5,
	0x4ed29c4e,
	0xa9e049a9,
	0x6cb4d86c,
	0x56faac56,
	0xf407f3f4,
	0xea25cfea,
	0x65afca65,
	0x7a8ef47a,
	0xaee947ae,
	0x8181008,
	0xbad56fba,
	0x7888f078,
	628050469,
	779246638,
	472135708,
	0xa6f157a6,
	0xb4c773b4,
	0xc65197c6,
	0xe823cbe8,
	0xdd7ca1dd,
	0x749ce874,
	522272287,
	0x4bdd964b,
	0xbddc61bd,
	0x8b860d8b,
	0x8a850f8a,
	0x7090e070,
	0x3e427c3e,
	0xb5c471b5,
	0x66aacc66,
	0x48d89048,
	50660867,
	0xf601f7f6,
	0xe121c0e,
	0x61a3c261,
	895445557,
	0x57f9ae57,
	0xb9d069b9,
	0x86911786,
	0xc15899c1,
	489110045,
	0x9eb9279e,
	0xe138d9e1,
	0xf813ebf8,
	0x98b32b98,
	288563729,
	0x69bbd269,
	0xd970a9d9,
	0x8e89078e,
	0x94a73394,
	0x9bb62d9b,
	505560094,
	0x87921587,
	0xe920c9e9,
	0xce4987ce,
	0x55ffaa55,
	678973480,
	0xdf7aa5df,
	0x8c8f038c,
	0xa1f859a1,
	0x89800989,
	0xd171a0d,
	0xbfda65bf,
	0xe631d7e6,
	0x42c68442,
	0x68b8d068,
	0x41c38241,
	0x99b02999,
	762796589,
	0xf111e0f,
	0xb0cb7bb0,
	0x54fca854,
	0xbbd66dbb,
	372911126
];
const T4 = [
	0x6363a5c6,
	0x7c7c84f8,
	0x777799ee,
	0x7b7b8df6,
	0xf2f20dff,
	0x6b6bbdd6,
	0x6f6fb1de,
	0xc5c55491,
	808472672,
	16843522,
	0x6767a9ce,
	724270422,
	0xfefe19e7,
	0xd7d762b5,
	0xababe64d,
	0x76769aec,
	0xcaca458f,
	0x82829d1f,
	0xc9c94089,
	0x7d7d87fa,
	0xfafa15ef,
	0x5959ebb2,
	0x4747c98e,
	0xf0f00bfb,
	0xadadec41,
	0xd4d467b3,
	0xa2a2fd5f,
	0xafafea45,
	0x9c9cbf23,
	0xa4a4f753,
	0x727296e4,
	0xc0c05b9b,
	0xb7b7c275,
	0xfdfd1ce1,
	0x9393ae3d,
	640051788,
	909531756,
	0x3f3f417e,
	0xf7f702f5,
	0xcccc4f83,
	875846760,
	0xa5a5f451,
	0xe5e534d1,
	0xf1f108f9,
	0x717193e2,
	0xd8d873ab,
	825316194,
	353713962,
	67374088,
	0xc7c75295,
	589522246,
	0xc3c35e9d,
	404236336,
	0x9696a137,
	84217610,
	0x9a9ab52f,
	0x707090e,
	303183396,
	0x80809b1b,
	0xe2e23ddf,
	0xebeb26cd,
	656894286,
	0xb2b2cd7f,
	0x75759fea,
	0x9091b12,
	0x83839e1d,
	741110872,
	437923380,
	454765878,
	0x6e6eb2dc,
	0x5a5aeeb4,
	0xa0a0fb5b,
	0x5252f6a4,
	993742198,
	0xd6d661b7,
	0xb3b3ce7d,
	690584402,
	0xe3e33edd,
	791638366,
	0x84849713,
	0x5353f5a6,
	0xd1d168b9,
	0,
	0xeded2cc1,
	538992704,
	0xfcfc1fe3,
	0xb1b1c879,
	0x5b5bedb6,
	0x6a6abed4,
	0xcbcb468d,
	0xbebed967,
	960056178,
	0x4a4ade94,
	0x4c4cd498,
	0x5858e8b0,
	0xcfcf4a85,
	0xd0d06bbb,
	0xefef2ac5,
	0xaaaae54f,
	0xfbfb16ed,
	0x4343c586,
	0x4d4dd79a,
	859002214,
	0x85859411,
	0x4545cf8a,
	0xf9f910e9,
	33687044,
	0x7f7f81fe,
	0x5050f0a0,
	0x3c3c4478,
	0x9f9fba25,
	0xa8a8e34b,
	0x5151f3a2,
	0xa3a3fe5d,
	0x4040c080,
	0x8f8f8a05,
	0x9292ad3f,
	0x9d9dbc21,
	943212656,
	0xf5f504f1,
	0xbcbcdf63,
	0xb6b6c177,
	0xdada75af,
	555836226,
	269496352,
	0xffff1ae5,
	0xf3f30efd,
	0xd2d26dbf,
	0xcdcd4c81,
	0xc0c1418,
	320025894,
	0xecec2fc3,
	0x5f5fe1be,
	0x9797a235,
	0x4444cc88,
	387397934,
	0xc4c45793,
	0xa7a7f255,
	0x7e7e82fc,
	0x3d3d477a,
	0x6464acc8,
	0x5d5de7ba,
	421079858,
	0x737395e6,
	0x6060a0c0,
	0x81819819,
	0x4f4fd19e,
	0xdcdc7fa3,
	572679748,
	707427924,
	0x9090ab3b,
	0x8888830b,
	0x4646ca8c,
	0xeeee29c7,
	0xb8b8d36b,
	336870440,
	0xdede79a7,
	0x5e5ee2bc,
	0xb0b1d16,
	0xdbdb76ad,
	0xe0e03bdb,
	842159716,
	976899700,
	0xa0a1e14,
	0x4949db92,
	0x6060a0c,
	606366792,
	0x5c5ce4b8,
	0xc2c25d9f,
	0xd3d36ebd,
	0xacacef43,
	0x6262a6c4,
	0x9191a839,
	0x9595a431,
	0xe4e437d3,
	0x79798bf2,
	0xe7e732d5,
	0xc8c8438b,
	926374254,
	0x6d6db7da,
	0x8d8d8c01,
	0xd5d564b1,
	0x4e4ed29c,
	0xa9a9e049,
	0x6c6cb4d8,
	0x5656faac,
	0xf4f407f3,
	0xeaea25cf,
	0x6565afca,
	0x7a7a8ef4,
	0xaeaee947,
	0x8081810,
	0xbabad56f,
	0x787888f0,
	623210314,
	774795868,
	471606328,
	0xa6a6f157,
	0xb4b4c773,
	0xc6c65197,
	0xe8e823cb,
	0xdddd7ca1,
	0x74749ce8,
	522133822,
	0x4b4bdd96,
	0xbdbddc61,
	0x8b8b860d,
	0x8a8a850f,
	0x707090e0,
	0x3e3e427c,
	0xb5b5c471,
	0x6666aacc,
	0x4848d890,
	50529542,
	0xf6f601f7,
	0xe0e121c,
	0x6161a3c2,
	892690282,
	0x5757f9ae,
	0xb9b9d069,
	0x86869117,
	0xc1c15899,
	488449850,
	0x9e9eb927,
	0xe1e138d9,
	0xf8f813eb,
	0x9898b32b,
	286339874,
	0x6969bbd2,
	0xd9d970a9,
	0x8e8e8907,
	0x9494a733,
	0x9b9bb62d,
	505291324,
	0x87879215,
	0xe9e920c9,
	0xcece4987,
	0x5555ffaa,
	673740880,
	0xdfdf7aa5,
	0x8c8c8f03,
	0xa1a1f859,
	0x89898009,
	0xd0d171a,
	0xbfbfda65,
	0xe6e631d7,
	0x4242c684,
	0x6868b8d0,
	0x4141c382,
	0x9999b029,
	757954394,
	0xf0f111e,
	0xb0b0cb7b,
	0x5454fca8,
	0xbbbbd66d,
	370555436
];
const T5 = [
	0x51f4a750,
	0x7e416553,
	437757123,
	975658646,
	0x3bab6bcb,
	530400753,
	0xacfa58ab,
	0x4be30393,
	540080725,
	0xad766df6,
	0x88cc7691,
	0xf5024c25,
	0x4fe5d7fc,
	0xc52acbd7,
	641025152,
	0xb562a38f,
	0xdeb15a49,
	632953703,
	0x45ea0e98,
	0x5dfec0e1,
	0xc32f7502,
	0x814cf012,
	0x8d4697a3,
	0x6bd3f9c6,
	59727847,
	361929877,
	0xbf6d7aeb,
	0x955259da,
	0xd4be832d,
	0x587421d3,
	0x49e06929,
	0x8ec9c844,
	0x75c2896a,
	0xf48e7978,
	0x99583e6b,
	666464733,
	0xbee14fb6,
	0xf088ad17,
	0xc920ac66,
	0x7dce3ab4,
	0x63df4a18,
	0xe51a3182,
	0x97513360,
	0x62537f45,
	0xb16477e0,
	0xbb6bae84,
	0xfe81a01c,
	0xf9082b94,
	0x70486858,
	0x8f45fd19,
	0x94de6c87,
	0x527bf8b7,
	0xab73d323,
	0x724b02e2,
	0xe31f8f57,
	0x6655ab2a,
	0xb2eb2807,
	800440835,
	0x86c57b9a,
	0xd33708a5,
	807962610,
	599762354,
	33778362,
	0xed16825c,
	0x8acf1c2b,
	0xa779b492,
	0xf307f2f0,
	0x4e69e2a1,
	0x65daf4cd,
	0x605bed5,
	0xd134621f,
	0xc4a6fe8a,
	875451293,
	0xa2f355a0,
	92987698,
	0xa4f6eb75,
	0xb83ec39,
	0x4060efaa,
	0x5e719f06,
	0xbd6e1051,
	0x3e218af9,
	0x96dd063d,
	0xdd3e05ae,
	0x4de6bd46,
	0x91548db5,
	0x71c45d05,
	67556463,
	0x605015ff,
	429456164,
	0xd6bde997,
	0x894043cc,
	0x67d99e77,
	0xb0e842bd,
	0x7898b88,
	0xe7195b38,
	0x79c8eedb,
	0xa17c0a47,
	0x7c420fe9,
	0xf8841ec9,
	0,
	0x9808683,
	841739592,
	504459436,
	0x6c5a724e,
	0xfd0efffb,
	0xf853856,
	0x3daed51e,
	908933415,
	0xa0fd964,
	0x685ca621,
	0x9b5b54d1,
	607530554,
	0xc0a67b1,
	0x9357e70f,
	0xb4ee96d2,
	463180190,
	0x80c0c54f,
	0x61dc20a2,
	0x5a774b69,
	470948374,
	0xe293ba0a,
	0xc0a02ae5,
	0x3c22e043,
	303765277,
	0xe090d0b,
	0xf28bc7ad,
	766945465,
	337553864,
	0x57f11985,
	0xaf75074c,
	0xee99ddbb,
	0xa37f60fd,
	0xf701269f,
	0x5c72f5bc,
	0x44663bc5,
	0x5bfb7e34,
	0x8b432976,
	0xcb23c6dc,
	0xb6edfc68,
	0xb8e4f163,
	0xd731dcca,
	0x42638510,
	328671808,
	0x84c61120,
	0x854a247d,
	0xd2bb3df8,
	0xaef93211,
	0xc729a16d,
	496906059,
	0xdcb230f3,
	0xd8652ec,
	0x77c1e3d0,
	733156972,
	0xa970b999,
	294930682,
	0x47e96422,
	0xa8fc8cc4,
	0xa0f03f1a,
	0x567d2cd8,
	573804783,
	0x87494ec7,
	0xd938d1c1,
	0x8ccaa2fe,
	0x98d40b36,
	0xa6f581cf,
	0xa57ade28,
	0xdab78e26,
	0x3fadbfa4,
	742039012,
	0x5078920d,
	0x6a5fcc9b,
	0x547e4662,
	0xf68d13c2,
	0x90d8b8e8,
	775550814,
	0x82c3aff5,
	0x9f5d80be,
	0x69d0937c,
	0x6fd52da9,
	0xcf2512b3,
	0xc8ac993b,
	270040487,
	0xe89c636e,
	0xdb3bbb7b,
	0xcd267809,
	0x6e5918f4,
	0xec9ab701,
	0x834f9aa8,
	0xe6956e65,
	0xaaffe67e,
	566021896,
	0xef15e8e6,
	0xbae79bd9,
	0x4a6f36ce,
	0xea9f09d4,
	699432150,
	832877231,
	708780849,
	0xc6a59430,
	899835584,
	0x744ebc37,
	0xfc82caa6,
	0xe090d0b0,
	866637845,
	0xf104984a,
	0x41ecdaf7,
	0x7fcd500e,
	395441711,
	0x764dd68d,
	0x43efb04d,
	0xccaa4d54,
	0xe49604df,
	0x9ed1b5e3,
	0x4c6a881b,
	0xc12c1fb8,
	0x4665517f,
	0x9d5eea04,
	25965917,
	0xfa877473,
	0xfb0b412e,
	0xb3671d5a,
	0x92dbd252,
	0xe9105633,
	0x6dd64713,
	0x9ad7618c,
	933301370,
	0x59f8148e,
	0xeb133c89,
	0xcea927ee,
	0xb761c935,
	0xe11ce5ed,
	0x7a47b13c,
	0x9cd2df59,
	0x55f2733f,
	404016761,
	0x73c737bf,
	0x53f7cdea,
	0x5ffdaa5b,
	0xdf3d6f14,
	0x7844db86,
	0xcaaff381,
	0xb968c43e,
	941896748,
	0xc2a3405f,
	371049330,
	0xbce2250c,
	675039627,
	0xff0d9541,
	967311729,
	0x80cb3de,
	0xd8b4e49c,
	0x6456c190,
	0x7bcb8461,
	0xd532b670,
	0x486c5c74,
	0xd0b85742
];
const T6 = [
	0x5051f4a7,
	0x537e4165,
	0xc31a17a4,
	0x963a275e,
	0xcb3bab6b,
	0xf11f9d45,
	0xabacfa58,
	0x934be303,
	0x552030fa,
	0xf6ad766d,
	0x9188cc76,
	636813900,
	0xfc4fe5d7,
	0xd7c52acb,
	0x80263544,
	0x8fb562a3,
	0x49deb15a,
	0x6725ba1b,
	0x9845ea0e,
	0xe15dfec0,
	46346101,
	310463728,
	0xa38d4697,
	0xc66bd3f9,
	0xe7038f5f,
	0x9515929c,
	0xebbf6d7a,
	0xda955259,
	768917123,
	0xd3587421,
	692707433,
	0x448ec9c8,
	0x6a75c289,
	0x78f48e79,
	0x6b99583e,
	0xdd27b971,
	0xb6bee14f,
	401639597,
	0x66c920ac,
	0xb47dce3a,
	409198410,
	0x82e51a31,
	0x60975133,
	0x4562537f,
	0xe0b16477,
	0x84bb6bae,
	486441376,
	0x94f9082b,
	0x58704868,
	428819965,
	0x8794de6c,
	0xb7527bf8,
	598438867,
	0xe2724b02,
	0x57e31f8f,
	711349675,
	0x7b2eb28,
	53458370,
	0x9a86c57b,
	0xa5d33708,
	0xf2302887,
	0xb223bfa5,
	0xba02036a,
	0x5ced1682,
	730517276,
	0x92a779b4,
	0xf0f307f2,
	0xa14e69e2,
	0xcd65daf4,
	0xd50605be,
	533804130,
	0x8ac4a6fe,
	0x9d342e53,
	0xa0a2f355,
	839224033,
	0x75a4f6eb,
	957055980,
	0xaa4060ef,
	0x65e719f,
	0x51bd6e10,
	0xf93e218a,
	0x3d96dd06,
	0xaedd3e05,
	0x464de6bd,
	0xb591548d,
	91341917,
	0x6f0406d4,
	0xff605015,
	605657339,
	0x97d6bde9,
	0xcc894043,
	0x7767d99e,
	0xbdb0e842,
	0x8807898b,
	954669403,
	0xdb79c8ee,
	0x47a17c0a,
	0xe97c420f,
	0xc9f8841e,
	0,
	0x83098086,
	0x48322bed,
	0xac1e1170,
	0x4e6c5a72,
	0xfbfd0eff,
	0x560f8538,
	507358933,
	657861945,
	0x640a0fd9,
	560487590,
	0xd19b5b54,
	975451694,
	0xb10c0a67,
	0xf9357e7,
	0xd2b4ee96,
	0x9e1b9b91,
	0x4f80c0c5,
	0xa261dc20,
	0x695a774b,
	370938394,
	0xae293ba,
	0xe5c0a02a,
	0x433c22e0,
	487725847,
	0xb0e090d,
	0xadf28bc7,
	0xb92db6a8,
	0xc8141ea9,
	0x8557f119,
	0x4caf7507,
	0xbbee99dd,
	0xfda37f60,
	0x9ff70126,
	0xbc5c72f5,
	0xc544663b,
	878443390,
	0x768b4329,
	0xdccb23c6,
	0x68b6edfc,
	0x63b8e4f1,
	0xcad731dc,
	272786309,
	0x40139722,
	545572369,
	0x7d854a24,
	0xf8d2bb3d,
	296679730,
	0x6dc729a1,
	0x4b1d9e2f,
	0xf3dcb230,
	0xec0d8652,
	0xd077c1e3,
	0x6c2bb316,
	0x99a970b9,
	0xfa119448,
	575138148,
	0xc4a8fc8c,
	446754879,
	0xd8567d2c,
	0xef223390,
	0xc787494e,
	0xc1d938d1,
	0xfe8ccaa2,
	915985419,
	0xcfa6f581,
	681933534,
	651868046,
	0xa43fadbf,
	0xe42c3a9d,
	0xd507892,
	0x9b6a5fcc,
	0x62547e46,
	0xc2f68d13,
	0xe890d8b8,
	0x5e2e39f7,
	0xf582c3af,
	0xbe9f5d80,
	0x7c69d093,
	0xa96fd52d,
	0xb3cf2512,
	0x3bc8ac99,
	0xa710187d,
	0x6ee89c63,
	0x7bdb3bbb,
	0x9cd2678,
	0xf46e5918,
	32283319,
	0xa8834f9a,
	0x65e6956e,
	0x7eaaffe6,
	0x821bccf,
	0xe6ef15e8,
	0xd9bae79b,
	0xce4a6f36,
	0xd4ea9f09,
	0xd629b07c,
	0xaf31a4b2,
	824852259,
	818324884,
	0xc035a266,
	930369212,
	0xa6fc82ca,
	0xb0e090d0,
	355706840,
	0x4af10498,
	0xf741ecda,
	0xe7fcd50,
	790073846,
	0x8d764dd6,
	0x4d43efb0,
	0x54ccaa4d,
	0xdfe49604,
	0xe39ed1b5,
	457992840,
	0xb8c12c1f,
	0x7f466551,
	77422314,
	0x5d018c35,
	0x73fa8774,
	788204353,
	0x5ab3671d,
	0x5292dbd2,
	870912086,
	325965383,
	0x8c9ad761,
	0x7a37a10c,
	0x8e59f814,
	0x89eb133c,
	0xeecea927,
	901210569,
	0xede11ce5,
	0x3c7a47b1,
	0x599cd2df,
	0x3f55f273,
	0x791814ce,
	0xbf73c737,
	0xea53f7cd,
	0x5b5ffdaa,
	350174575,
	0x867844db,
	0x81caaff3,
	0x3eb968c4,
	741876788,
	0x5fc2a340,
	0x72161dc3,
	0xcbce225,
	0x8b283c49,
	0x41ff0d95,
	0x7139a801,
	0xde080cb3,
	0x9cd8b4e4,
	0x906456c1,
	0x617bcb84,
	0x70d532b6,
	0x74486c5c,
	0x42d0b857
];
const T7 = [
	0xa75051f4,
	0x65537e41,
	0xa4c31a17,
	0x5e963a27,
	0x6bcb3bab,
	0x45f11f9d,
	0x58abacfa,
	59984867,
	0xfa552030,
	0x6df6ad76,
	0x769188cc,
	0x4c25f502,
	0xd7fc4fe5,
	0xcbd7c52a,
	0x44802635,
	0xa38fb562,
	0x5a49deb1,
	459744698,
	0xe9845ea,
	0xc0e15dfe,
	0x7502c32f,
	0xf012814c,
	0x97a38d46,
	0xf9c66bd3,
	0x5fe7038f,
	0x9c951592,
	0x7aebbf6d,
	0x59da9552,
	0x832dd4be,
	567498868,
	0x692949e0,
	0xc8448ec9,
	0x896a75c2,
	0x7978f48e,
	1047239e3,
	0x71dd27b9,
	0x4fb6bee1,
	0xad17f088,
	0xac66c920,
	984907214,
	0x4a1863df,
	830661914,
	861968209,
	0x7f456253,
	0x77e0b164,
	0xae84bb6b,
	0xa01cfe81,
	731183368,
	0x68587048,
	0xfd198f45,
	0x6c8794de,
	0xf8b7527b,
	0xd323ab73,
	48394827,
	0x8f57e31f,
	0xab2a6655,
	671593195,
	0xc2032fb5,
	0x7b9a86c5,
	0x8a5d337,
	0x87f23028,
	0xa5b223bf,
	0x6aba0203,
	0x825ced16,
	472615631,
	0xb492a779,
	0xf2f0f307,
	0xe2a14e69,
	0xf4cd65da,
	0xbed50605,
	0x621fd134,
	0xfe8ac4a6,
	0x539d342e,
	0x55a0a2f3,
	0xe132058a,
	0xeb75a4f6,
	0xec390b83,
	0xefaa4060,
	0x9f065e71,
	273792366,
	0x8af93e21,
	0x63d96dd,
	95345982,
	0xbd464de6,
	0x8db59154,
	0x5d0571c4,
	0xd46f0406,
	369057872,
	0xfb241998,
	0xe997d6bd,
	0x43cc8940,
	0x9e7767d9,
	0x42bdb0e8,
	0x8b880789,
	0x5b38e719,
	0xeedb79c8,
	0xa47a17c,
	0xfe97c42,
	516552836,
	0,
	0x86830980,
	0xed48322b,
	0x70ac1e11,
	0x724e6c5a,
	0xfffbfd0e,
	945164165,
	0xd51e3dae,
	958871085,
	0xd9640a0f,
	0xa621685c,
	0x54d19b5b,
	775562294,
	0x67b10c0a,
	0xe70f9357,
	0x96d2b4ee,
	0x919e1b9b,
	0xc54f80c0,
	547512796,
	0x4b695a77,
	437656594,
	0xba0ae293,
	719700128,
	0xe0433c22,
	387781147,
	0xd0b0e09,
	0xc7adf28b,
	0xa8b92db6,
	0xa9c8141e,
	428169201,
	0x74caf75,
	0xddbbee99,
	0x60fda37f,
	648017665,
	0xf5bc5c72,
	0x3bc54466,
	0x7e345bfb,
	695634755,
	0xc6dccb23,
	0xfc68b6ed,
	0xf163b8e4,
	0xdccad731,
	0x85104263,
	574624663,
	287343814,
	612205898,
	0x3df8d2bb,
	840019705,
	0xa16dc729,
	793451934,
	821288114,
	0x52ec0d86,
	0xe3d077c1,
	376187827,
	0xb999a970,
	0x48fa1194,
	0x642247e9,
	0x8cc4a8fc,
	0x3f1aa0f0,
	752375421,
	0x90ef2233,
	0x4ec78749,
	0xd1c1d938,
	0xa2fe8cca,
	0xb3698d4,
	0x81cfa6f5,
	0xde28a57a,
	0x8e26dab7,
	0xbfa43fad,
	0x9de42c3a,
	0x920d5078,
	0xcc9b6a5f,
	0x4662547e,
	331544205,
	0xb8e890d8,
	0xf75e2e39,
	0xaff582c3,
	0x80be9f5d,
	0x937c69d0,
	766078933,
	313773861,
	0x993bc8ac,
	0x7da71018,
	0x636ee89c,
	0xbb7bdb3b,
	0x7809cd26,
	418672217,
	0xb701ec9a,
	0x9aa8834f,
	0x6e65e695,
	0xe67eaaff,
	0xcf0821bc,
	0xe8e6ef15,
	0x9bd9bae7,
	919489135,
	0x9d4ea9f,
	0x7cd629b0,
	0xb2af31a4,
	590424639,
	0x9430c6a5,
	0x66c035a2,
	0xbc37744e,
	0xcaa6fc82,
	0xd0b0e090,
	0xd81533a7,
	0x984af104,
	0xdaf741ec,
	0x500e7fcd,
	0xf62f1791,
	0xd68d764d,
	0xb04d43ef,
	0x4d54ccaa,
	81781910,
	0xb5e39ed1,
	0x881b4c6a,
	532201772,
	0x517f4665,
	0xea049d5e,
	895287692,
	0x7473fa87,
	0x412efb0b,
	492483431,
	0xd25292db,
	0x5633e910,
	0x47136dd6,
	0x618c9ad7,
	0xc7a37a1,
	344873464,
	0x3c89eb13,
	669961897,
	0xc935b761,
	0xe5ede11c,
	0xb13c7a47,
	0xdf599cd2,
	0x733f55f2,
	0xce791814,
	935293895,
	0xcdea53f7,
	0xaa5b5ffd,
	0x6f14df3d,
	0xdb867844,
	0xf381caaf,
	0xc43eb968,
	875313188,
	0x405fc2a3,
	0xc372161d,
	621591778,
	0x498b283c,
	0x9541ff0d,
	24197544,
	0xb3de080c,
	0xe49cd8b4,
	0xc1906456,
	0x84617bcb,
	0xb670d532,
	0x5c74486c,
	0x5742d0b8
];
const T8 = [
	0xf4a75051,
	0x4165537e,
	396673818,
	660510266,
	0xab6bcb3b,
	0x9d45f11f,
	0xfa58abac,
	0xe303934b,
	821712160,
	0x766df6ad,
	0xcc769188,
	38544885,
	0xe5d7fc4f,
	718002117,
	893681702,
	0x62a38fb5,
	0xb15a49de,
	0xba1b6725,
	0xea0e9845,
	0xfec0e15d,
	796197571,
	0x4cf01281,
	0x4697a38d,
	0xd3f9c66b,
	0x8f5fe703,
	0x929c9515,
	0x6d7aebbf,
	0x5259da95,
	0xbe832dd4,
	0x7421d358,
	0xe0692949,
	0xc9c8448e,
	0xc2896a75,
	0x8e7978f4,
	0x583e6b99,
	0xb971dd27,
	0xe14fb6be,
	0x88ad17f0,
	548169417,
	0xce3ab47d,
	0xdf4a1863,
	439452389,
	0x51336097,
	0x537f4562,
	0x6477e0b1,
	0x6bae84bb,
	0x81a01cfe,
	0x82b94f9,
	0x48685870,
	0x45fd198f,
	0xde6c8794,
	0x7bf8b752,
	0x73d323ab,
	0x4b02e272,
	529487843,
	0x55ab2a66,
	0xeb2807b2,
	0xb5c2032f,
	0xc57b9a86,
	923313619,
	679998e3,
	0xbfa5b223,
	57326082,
	377642221,
	0xcf1c2b8a,
	0x79b492a7,
	0x7f2f0f3,
	0x69e2a14e,
	0xdaf4cd65,
	96392454,
	878845905,
	0xa6fe8ac4,
	777231668,
	0xf355a0a2,
	0x8ae13205,
	0xf6eb75a4,
	0x83ec390b,
	0x60efaa40,
	0x719f065e,
	0x6e1051bd,
	562755902,
	0xdd063d96,
	0x3e05aedd,
	0xe6bd464d,
	0x548db591,
	0xc45d0571,
	0x6d46f04,
	0x5015ff60,
	0x98fb2419,
	0xbde997d6,
	0x4043cc89,
	0xd99e7767,
	0xe842bdb0,
	0x898b8807,
	425408743,
	0xc8eedb79,
	0x7c0a47a1,
	0x420fe97c,
	0x841ec9f8,
	0,
	0x80868309,
	736970802,
	292596766,
	0x5a724e6c,
	0xefffbfd,
	0x8538560f,
	0xaed51e3d,
	758720310,
	0xfd9640a,
	0x5ca62168,
	0x5b54d19b,
	908999204,
	0xa67b10c,
	0x57e70f93,
	0xee96d2b4,
	0x9b919e1b,
	0xc0c54f80,
	0xdc20a261,
	0x774b695a,
	303699484,
	0x93ba0ae2,
	0xa02ae5c0,
	585122620,
	454499602,
	0x90d0b0e,
	0x8bc7adf2,
	0xb6a8b92d,
	514443284,
	0xf1198557,
	0x75074caf,
	0x99ddbbee,
	0x7f60fda3,
	19308535,
	0x72f5bc5c,
	0x663bc544,
	0xfb7e345b,
	0x4329768b,
	600235211,
	0xedfc68b6,
	0xe4f163b8,
	836553431,
	0x63851042,
	0x97224013,
	0xc6112084,
	0x4a247d85,
	0xbb3df8d2,
	0xf93211ae,
	698445255,
	0x9e2f4b1d,
	0xb230f3dc,
	0x8652ec0d,
	0xc1e3d077,
	0xb3166c2b,
	0x70b999a9,
	0x9448fa11,
	0xe9642247,
	0xfc8cc4a8,
	0xf03f1aa0,
	0x7d2cd856,
	865136418,
	0x494ec787,
	953270745,
	0xcaa2fe8c,
	0xd40b3698,
	0xf581cfa6,
	0x7ade28a5,
	0xb78e26da,
	0xadbfa43f,
	983426092,
	0x78920d50,
	0x5fcc9b6a,
	0x7e466254,
	0x8d13c2f6,
	0xd8b8e890,
	972512814,
	0xc3aff582,
	0x5d80be9f,
	0xd0937c69,
	0xd52da96f,
	621982671,
	0xac993bc8,
	410887952,
	0x9c636ee8,
	0x3bbb7bdb,
	645401037,
	0x5918f46e,
	0x9ab701ec,
	0x4f9aa883,
	0x956e65e6,
	0xffe67eaa,
	0xbccf0821,
	367585007,
	0xe79bd9ba,
	0x6f36ce4a,
	0x9f09d4ea,
	0xb07cd629,
	0xa4b2af31,
	0x3f23312a,
	0xa59430c6,
	0xa266c035,
	0x4ebc3774,
	0x82caa6fc,
	0x90d0b0e0,
	0xa7d81533,
	77089521,
	0xecdaf741,
	0xcd500e7f,
	0x91f62f17,
	0x4dd68d76,
	0xefb04d43,
	0xaa4d54cc,
	0x9604dfe4,
	0xd1b5e39e,
	0x6a881b4c,
	740276417,
	0x65517f46,
	0x5eea049d,
	0x8c355d01,
	0x877473fa,
	0xb412efb,
	0x671d5ab3,
	0xdbd25292,
	274084841,
	0xd647136d,
	0xd7618c9a,
	0xa10c7a37,
	0xf8148e59,
	322734571,
	0xa927eece,
	0x61c935b7,
	484830689,
	0x47b13c7a,
	0xd2df599c,
	0xf2733f55,
	349075736,
	0xc737bf73,
	0xf7cdea53,
	0xfdaa5b5f,
	0x3d6f14df,
	0x44db8678,
	0xaff381ca,
	0x68c43eb9,
	607398968,
	0xa3405fc2,
	499347990,
	0xe2250cbc,
	0x3c498b28,
	0xd9541ff,
	0xa8017139,
	0xcb3de08,
	0xb4e49cd8,
	0x56c19064,
	0xcb84617b,
	850817237,
	0x6c5c7448,
	0xb85742d0
];
const U1 = [
	0,
	0xe090d0b,
	470948374,
	303765277,
	941896748,
	908933415,
	607530554,
	708780849,
	0x70486858,
	0x7e416553,
	0x6c5a724e,
	0x62537f45,
	0x486c5c74,
	0x4665517f,
	0x547e4662,
	0x5a774b69,
	0xe090d0b0,
	0xee99ddbb,
	0xfc82caa6,
	0xf28bc7ad,
	0xd8b4e49c,
	0xd6bde997,
	0xc4a6fe8a,
	0xcaaff381,
	0x90d8b8e8,
	0x9ed1b5e3,
	0x8ccaa2fe,
	0x82c3aff5,
	0xa8fc8cc4,
	0xa6f581cf,
	0xb4ee96d2,
	0xbae79bd9,
	0xdb3bbb7b,
	0xd532b670,
	0xc729a16d,
	0xc920ac66,
	0xe31f8f57,
	0xed16825c,
	0xff0d9541,
	0xf104984a,
	0xab73d323,
	0xa57ade28,
	0xb761c935,
	0xb968c43e,
	0x9357e70f,
	0x9d5eea04,
	0x8f45fd19,
	0x814cf012,
	0x3bab6bcb,
	899835584,
	666464733,
	699432150,
	59727847,
	0xd8652ec,
	530400753,
	294930682,
	0x4be30393,
	0x45ea0e98,
	0x57f11985,
	0x59f8148e,
	0x73c737bf,
	0x7dce3ab4,
	0x6fd52da9,
	0x61dc20a2,
	0xad766df6,
	0xa37f60fd,
	0xb16477e0,
	0xbf6d7aeb,
	0x955259da,
	0x9b5b54d1,
	0x894043cc,
	0x87494ec7,
	0xdd3e05ae,
	0xd33708a5,
	0xc12c1fb8,
	0xcf2512b3,
	0xe51a3182,
	0xeb133c89,
	0xf9082b94,
	0xf701269f,
	0x4de6bd46,
	0x43efb04d,
	0x51f4a750,
	0x5ffdaa5b,
	0x75c2896a,
	0x7bcb8461,
	0x69d0937c,
	0x67d99e77,
	0x3daed51e,
	866637845,
	566021896,
	800440835,
	92987698,
	0xb83ec39,
	429456164,
	395441711,
	0x764dd68d,
	0x7844db86,
	0x6a5fcc9b,
	0x6456c190,
	0x4e69e2a1,
	0x4060efaa,
	0x527bf8b7,
	0x5c72f5bc,
	0x605bed5,
	0x80cb3de,
	437757123,
	337553864,
	0x3e218af9,
	807962610,
	573804783,
	742039012,
	0x96dd063d,
	0x98d40b36,
	0x8acf1c2b,
	0x84c61120,
	0xaef93211,
	0xa0f03f1a,
	0xb2eb2807,
	0xbce2250c,
	0xe6956e65,
	0xe89c636e,
	0xfa877473,
	0xf48e7978,
	0xdeb15a49,
	0xd0b85742,
	0xc2a3405f,
	0xccaa4d54,
	0x41ecdaf7,
	0x4fe5d7fc,
	0x5dfec0e1,
	0x53f7cdea,
	0x79c8eedb,
	0x77c1e3d0,
	0x65daf4cd,
	0x6bd3f9c6,
	832877231,
	0x3fadbfa4,
	766945465,
	599762354,
	0x9808683,
	0x7898b88,
	361929877,
	463180190,
	0xa17c0a47,
	0xaf75074c,
	0xbd6e1051,
	0xb3671d5a,
	0x99583e6b,
	0x97513360,
	0x854a247d,
	0x8b432976,
	0xd134621f,
	0xdf3d6f14,
	0xcd267809,
	0xc32f7502,
	0xe9105633,
	0xe7195b38,
	0xf5024c25,
	0xfb0b412e,
	0x9ad7618c,
	0x94de6c87,
	0x86c57b9a,
	0x88cc7691,
	0xa2f355a0,
	0xacfa58ab,
	0xbee14fb6,
	0xb0e842bd,
	0xea9f09d4,
	0xe49604df,
	0xf68d13c2,
	0xf8841ec9,
	0xd2bb3df8,
	0xdcb230f3,
	0xcea927ee,
	0xc0a02ae5,
	0x7a47b13c,
	0x744ebc37,
	0x6655ab2a,
	0x685ca621,
	0x42638510,
	0x4c6a881b,
	0x5e719f06,
	0x5078920d,
	0xa0fd964,
	67556463,
	371049330,
	404016761,
	841739592,
	0x3c22e043,
	775550814,
	540080725,
	0xec9ab701,
	0xe293ba0a,
	0xf088ad17,
	0xfe81a01c,
	0xd4be832d,
	0xdab78e26,
	0xc8ac993b,
	0xc6a59430,
	0x9cd2df59,
	0x92dbd252,
	0x80c0c54f,
	0x8ec9c844,
	0xa4f6eb75,
	0xaaffe67e,
	0xb8e4f163,
	0xb6edfc68,
	0xc0a67b1,
	33778362,
	270040487,
	504459436,
	875451293,
	975658646,
	675039627,
	641025152,
	0x7c420fe9,
	0x724b02e2,
	0x605015ff,
	0x6e5918f4,
	0x44663bc5,
	0x4a6f36ce,
	0x587421d3,
	0x567d2cd8,
	933301370,
	967311729,
	733156972,
	632953703,
	0xf853856,
	25965917,
	328671808,
	496906059,
	0x47e96422,
	0x49e06929,
	0x5bfb7e34,
	0x55f2733f,
	0x7fcd500e,
	0x71c45d05,
	0x63df4a18,
	0x6dd64713,
	0xd731dcca,
	0xd938d1c1,
	0xcb23c6dc,
	0xc52acbd7,
	0xef15e8e6,
	0xe11ce5ed,
	0xf307f2f0,
	0xfd0efffb,
	0xa779b492,
	0xa970b999,
	0xbb6bae84,
	0xb562a38f,
	0x9f5d80be,
	0x91548db5,
	0x834f9aa8,
	0x8d4697a3
];
const U2 = [
	0,
	0xb0e090d,
	370938394,
	487725847,
	741876788,
	657861945,
	975451694,
	824852259,
	0x58704868,
	0x537e4165,
	0x4e6c5a72,
	0x4562537f,
	0x74486c5c,
	0x7f466551,
	0x62547e46,
	0x695a774b,
	0xb0e090d0,
	0xbbee99dd,
	0xa6fc82ca,
	0xadf28bc7,
	0x9cd8b4e4,
	0x97d6bde9,
	0x8ac4a6fe,
	0x81caaff3,
	0xe890d8b8,
	0xe39ed1b5,
	0xfe8ccaa2,
	0xf582c3af,
	0xc4a8fc8c,
	0xcfa6f581,
	0xd2b4ee96,
	0xd9bae79b,
	0x7bdb3bbb,
	0x70d532b6,
	0x6dc729a1,
	0x66c920ac,
	0x57e31f8f,
	0x5ced1682,
	0x41ff0d95,
	0x4af10498,
	598438867,
	681933534,
	901210569,
	0x3eb968c4,
	0xf9357e7,
	77422314,
	428819965,
	310463728,
	0xcb3bab6b,
	0xc035a266,
	0xdd27b971,
	0xd629b07c,
	0xe7038f5f,
	0xec0d8652,
	0xf11f9d45,
	0xfa119448,
	0x934be303,
	0x9845ea0e,
	0x8557f119,
	0x8e59f814,
	0xbf73c737,
	0xb47dce3a,
	0xa96fd52d,
	0xa261dc20,
	0xf6ad766d,
	0xfda37f60,
	0xe0b16477,
	0xebbf6d7a,
	0xda955259,
	0xd19b5b54,
	0xcc894043,
	0xc787494e,
	0xaedd3e05,
	0xa5d33708,
	0xb8c12c1f,
	0xb3cf2512,
	0x82e51a31,
	0x89eb133c,
	0x94f9082b,
	0x9ff70126,
	0x464de6bd,
	0x4d43efb0,
	0x5051f4a7,
	0x5b5ffdaa,
	0x6a75c289,
	0x617bcb84,
	0x7c69d093,
	0x7767d99e,
	507358933,
	355706840,
	0x821bccf,
	53458370,
	839224033,
	957055980,
	605657339,
	790073846,
	0x8d764dd6,
	0x867844db,
	0x9b6a5fcc,
	0x906456c1,
	0xa14e69e2,
	0xaa4060ef,
	0xb7527bf8,
	0xbc5c72f5,
	0xd50605be,
	0xde080cb3,
	0xc31a17a4,
	0xc8141ea9,
	0xf93e218a,
	0xf2302887,
	0xef223390,
	0xe42c3a9d,
	0x3d96dd06,
	915985419,
	730517276,
	545572369,
	296679730,
	446754879,
	0x7b2eb28,
	0xcbce225,
	0x65e6956e,
	0x6ee89c63,
	0x73fa8774,
	0x78f48e79,
	0x49deb15a,
	0x42d0b857,
	0x5fc2a340,
	0x54ccaa4d,
	0xf741ecda,
	0xfc4fe5d7,
	0xe15dfec0,
	0xea53f7cd,
	0xdb79c8ee,
	0xd077c1e3,
	0xcd65daf4,
	0xc66bd3f9,
	0xaf31a4b2,
	0xa43fadbf,
	0xb92db6a8,
	0xb223bfa5,
	0x83098086,
	0x8807898b,
	0x9515929c,
	0x9e1b9b91,
	0x47a17c0a,
	0x4caf7507,
	0x51bd6e10,
	0x5ab3671d,
	0x6b99583e,
	0x60975133,
	0x7d854a24,
	0x768b4329,
	533804130,
	350174575,
	0x9cd2678,
	46346101,
	870912086,
	954669403,
	636813900,
	788204353,
	0x8c9ad761,
	0x8794de6c,
	0x9a86c57b,
	0x9188cc76,
	0xa0a2f355,
	0xabacfa58,
	0xb6bee14f,
	0xbdb0e842,
	0xd4ea9f09,
	0xdfe49604,
	0xc2f68d13,
	0xc9f8841e,
	0xf8d2bb3d,
	0xf3dcb230,
	0xeecea927,
	0xe5c0a02a,
	0x3c7a47b1,
	930369212,
	711349675,
	560487590,
	272786309,
	457992840,
	0x65e719f,
	0xd507892,
	0x640a0fd9,
	0x6f0406d4,
	0x72161dc3,
	0x791814ce,
	0x48322bed,
	0x433c22e0,
	0x5e2e39f7,
	0x552030fa,
	32283319,
	0xae293ba,
	401639597,
	486441376,
	768917123,
	651868046,
	0x3bc8ac99,
	818324884,
	0x599cd2df,
	0x5292dbd2,
	0x4f80c0c5,
	0x448ec9c8,
	0x75a4f6eb,
	0x7eaaffe6,
	0x63b8e4f1,
	0x68b6edfc,
	0xb10c0a67,
	0xba02036a,
	0xa710187d,
	0xac1e1170,
	0x9d342e53,
	0x963a275e,
	0x8b283c49,
	0x80263544,
	0xe97c420f,
	0xe2724b02,
	0xff605015,
	0xf46e5918,
	0xc544663b,
	0xce4a6f36,
	0xd3587421,
	0xd8567d2c,
	0x7a37a10c,
	0x7139a801,
	0x6c2bb316,
	0x6725ba1b,
	0x560f8538,
	0x5d018c35,
	0x40139722,
	0x4b1d9e2f,
	575138148,
	692707433,
	878443390,
	0x3f55f273,
	0xe7fcd50,
	91341917,
	409198410,
	325965383,
	0xcad731dc,
	0xc1d938d1,
	0xdccb23c6,
	0xd7c52acb,
	0xe6ef15e8,
	0xede11ce5,
	0xf0f307f2,
	0xfbfd0eff,
	0x92a779b4,
	0x99a970b9,
	0x84bb6bae,
	0x8fb562a3,
	0xbe9f5d80,
	0xb591548d,
	0xa8834f9a,
	0xa38d4697
];
const U3 = [
	0,
	0xd0b0e09,
	437656594,
	387781147,
	875313188,
	958871085,
	775562294,
	590424639,
	0x68587048,
	0x65537e41,
	0x724e6c5a,
	0x7f456253,
	0x5c74486c,
	0x517f4665,
	0x4662547e,
	0x4b695a77,
	0xd0b0e090,
	0xddbbee99,
	0xcaa6fc82,
	0xc7adf28b,
	0xe49cd8b4,
	0xe997d6bd,
	0xfe8ac4a6,
	0xf381caaf,
	0xb8e890d8,
	0xb5e39ed1,
	0xa2fe8cca,
	0xaff582c3,
	0x8cc4a8fc,
	0x81cfa6f5,
	0x96d2b4ee,
	0x9bd9bae7,
	0xbb7bdb3b,
	0xb670d532,
	0xa16dc729,
	0xac66c920,
	0x8f57e31f,
	0x825ced16,
	0x9541ff0d,
	0x984af104,
	0xd323ab73,
	0xde28a57a,
	0xc935b761,
	0xc43eb968,
	0xe70f9357,
	0xea049d5e,
	0xfd198f45,
	0xf012814c,
	0x6bcb3bab,
	0x66c035a2,
	0x71dd27b9,
	0x7cd629b0,
	0x5fe7038f,
	0x52ec0d86,
	0x45f11f9d,
	0x48fa1194,
	59984867,
	0xe9845ea,
	428169201,
	344873464,
	935293895,
	984907214,
	766078933,
	547512796,
	0x6df6ad76,
	0x60fda37f,
	0x77e0b164,
	0x7aebbf6d,
	0x59da9552,
	0x54d19b5b,
	0x43cc8940,
	0x4ec78749,
	95345982,
	0x8a5d337,
	532201772,
	313773861,
	830661914,
	0x3c89eb13,
	731183368,
	648017665,
	0xbd464de6,
	0xb04d43ef,
	0xa75051f4,
	0xaa5b5ffd,
	0x896a75c2,
	0x84617bcb,
	0x937c69d0,
	0x9e7767d9,
	0xd51e3dae,
	0xd81533a7,
	0xcf0821bc,
	0xc2032fb5,
	0xe132058a,
	0xec390b83,
	0xfb241998,
	0xf62f1791,
	0xd68d764d,
	0xdb867844,
	0xcc9b6a5f,
	0xc1906456,
	0xe2a14e69,
	0xefaa4060,
	0xf8b7527b,
	0xf5bc5c72,
	0xbed50605,
	0xb3de080c,
	0xa4c31a17,
	0xa9c8141e,
	0x8af93e21,
	0x87f23028,
	0x90ef2233,
	0x9de42c3a,
	0x63d96dd,
	0xb3698d4,
	472615631,
	287343814,
	840019705,
	0x3f1aa0f0,
	671593195,
	621591778,
	0x6e65e695,
	0x636ee89c,
	0x7473fa87,
	0x7978f48e,
	0x5a49deb1,
	0x5742d0b8,
	0x405fc2a3,
	0x4d54ccaa,
	0xdaf741ec,
	0xd7fc4fe5,
	0xc0e15dfe,
	0xcdea53f7,
	0xeedb79c8,
	0xe3d077c1,
	0xf4cd65da,
	0xf9c66bd3,
	0xb2af31a4,
	0xbfa43fad,
	0xa8b92db6,
	0xa5b223bf,
	0x86830980,
	0x8b880789,
	0x9c951592,
	0x919e1b9b,
	0xa47a17c,
	0x74caf75,
	273792366,
	492483431,
	1047239e3,
	861968209,
	612205898,
	695634755,
	0x621fd134,
	0x6f14df3d,
	0x7809cd26,
	0x7502c32f,
	0x5633e910,
	0x5b38e719,
	0x4c25f502,
	0x412efb0b,
	0x618c9ad7,
	0x6c8794de,
	0x7b9a86c5,
	0x769188cc,
	0x55a0a2f3,
	0x58abacfa,
	0x4fb6bee1,
	0x42bdb0e8,
	0x9d4ea9f,
	81781910,
	331544205,
	516552836,
	0x3df8d2bb,
	821288114,
	669961897,
	719700128,
	0xb13c7a47,
	0xbc37744e,
	0xab2a6655,
	0xa621685c,
	0x85104263,
	0x881b4c6a,
	0x9f065e71,
	0x920d5078,
	0xd9640a0f,
	0xd46f0406,
	0xc372161d,
	0xce791814,
	0xed48322b,
	0xe0433c22,
	0xf75e2e39,
	0xfa552030,
	0xb701ec9a,
	0xba0ae293,
	0xad17f088,
	0xa01cfe81,
	0x832dd4be,
	0x8e26dab7,
	0x993bc8ac,
	0x9430c6a5,
	0xdf599cd2,
	0xd25292db,
	0xc54f80c0,
	0xc8448ec9,
	0xeb75a4f6,
	0xe67eaaff,
	0xf163b8e4,
	0xfc68b6ed,
	0x67b10c0a,
	0x6aba0203,
	0x7da71018,
	0x70ac1e11,
	0x539d342e,
	0x5e963a27,
	0x498b283c,
	0x44802635,
	0xfe97c42,
	48394827,
	369057872,
	418672217,
	0x3bc54466,
	919489135,
	567498868,
	752375421,
	0xc7a37a1,
	24197544,
	376187827,
	459744698,
	945164165,
	895287692,
	574624663,
	793451934,
	0x642247e9,
	0x692949e0,
	0x7e345bfb,
	0x733f55f2,
	0x500e7fcd,
	0x5d0571c4,
	0x4a1863df,
	0x47136dd6,
	0xdccad731,
	0xd1c1d938,
	0xc6dccb23,
	0xcbd7c52a,
	0xe8e6ef15,
	0xe5ede11c,
	0xf2f0f307,
	0xfffbfd0e,
	0xb492a779,
	0xb999a970,
	0xae84bb6b,
	0xa38fb562,
	0x80be9f5d,
	0x8db59154,
	0x9aa8834f,
	0x97a38d46
];
const U4 = [
	0,
	0x90d0b0e,
	303699484,
	454499602,
	607398968,
	758720310,
	908999204,
	0x3f23312a,
	0x48685870,
	0x4165537e,
	0x5a724e6c,
	0x537f4562,
	0x6c5c7448,
	0x65517f46,
	0x7e466254,
	0x774b695a,
	0x90d0b0e0,
	0x99ddbbee,
	0x82caa6fc,
	0x8bc7adf2,
	0xb4e49cd8,
	0xbde997d6,
	0xa6fe8ac4,
	0xaff381ca,
	0xd8b8e890,
	0xd1b5e39e,
	0xcaa2fe8c,
	0xc3aff582,
	0xfc8cc4a8,
	0xf581cfa6,
	0xee96d2b4,
	0xe79bd9ba,
	0x3bbb7bdb,
	850817237,
	698445255,
	548169417,
	529487843,
	377642221,
	0xd9541ff,
	77089521,
	0x73d323ab,
	0x7ade28a5,
	0x61c935b7,
	0x68c43eb9,
	0x57e70f93,
	0x5eea049d,
	0x45fd198f,
	0x4cf01281,
	0xab6bcb3b,
	0xa266c035,
	0xb971dd27,
	0xb07cd629,
	0x8f5fe703,
	0x8652ec0d,
	0x9d45f11f,
	0x9448fa11,
	0xe303934b,
	0xea0e9845,
	0xf1198557,
	0xf8148e59,
	0xc737bf73,
	0xce3ab47d,
	0xd52da96f,
	0xdc20a261,
	0x766df6ad,
	0x7f60fda3,
	0x6477e0b1,
	0x6d7aebbf,
	0x5259da95,
	0x5b54d19b,
	0x4043cc89,
	0x494ec787,
	0x3e05aedd,
	923313619,
	740276417,
	621982671,
	439452389,
	322734571,
	0x82b94f9,
	19308535,
	0xe6bd464d,
	0xefb04d43,
	0xf4a75051,
	0xfdaa5b5f,
	0xc2896a75,
	0xcb84617b,
	0xd0937c69,
	0xd99e7767,
	0xaed51e3d,
	0xa7d81533,
	0xbccf0821,
	0xb5c2032f,
	0x8ae13205,
	0x83ec390b,
	0x98fb2419,
	0x91f62f17,
	0x4dd68d76,
	0x44db8678,
	0x5fcc9b6a,
	0x56c19064,
	0x69e2a14e,
	0x60efaa40,
	0x7bf8b752,
	0x72f5bc5c,
	96392454,
	0xcb3de08,
	396673818,
	514443284,
	562755902,
	679998e3,
	865136418,
	983426092,
	0xdd063d96,
	0xd40b3698,
	0xcf1c2b8a,
	0xc6112084,
	0xf93211ae,
	0xf03f1aa0,
	0xeb2807b2,
	0xe2250cbc,
	0x956e65e6,
	0x9c636ee8,
	0x877473fa,
	0x8e7978f4,
	0xb15a49de,
	0xb85742d0,
	0xa3405fc2,
	0xaa4d54cc,
	0xecdaf741,
	0xe5d7fc4f,
	0xfec0e15d,
	0xf7cdea53,
	0xc8eedb79,
	0xc1e3d077,
	0xdaf4cd65,
	0xd3f9c66b,
	0xa4b2af31,
	0xadbfa43f,
	0xb6a8b92d,
	0xbfa5b223,
	0x80868309,
	0x898b8807,
	0x929c9515,
	0x9b919e1b,
	0x7c0a47a1,
	0x75074caf,
	0x6e1051bd,
	0x671d5ab3,
	0x583e6b99,
	0x51336097,
	0x4a247d85,
	0x4329768b,
	878845905,
	0x3d6f14df,
	645401037,
	796197571,
	274084841,
	425408743,
	38544885,
	0xb412efb,
	0xd7618c9a,
	0xde6c8794,
	0xc57b9a86,
	0xcc769188,
	0xf355a0a2,
	0xfa58abac,
	0xe14fb6be,
	0xe842bdb0,
	0x9f09d4ea,
	0x9604dfe4,
	0x8d13c2f6,
	0x841ec9f8,
	0xbb3df8d2,
	0xb230f3dc,
	0xa927eece,
	0xa02ae5c0,
	0x47b13c7a,
	0x4ebc3774,
	0x55ab2a66,
	0x5ca62168,
	0x63851042,
	0x6a881b4c,
	0x719f065e,
	0x78920d50,
	0xfd9640a,
	0x6d46f04,
	499347990,
	349075736,
	736970802,
	585122620,
	972512814,
	821712160,
	0x9ab701ec,
	0x93ba0ae2,
	0x88ad17f0,
	0x81a01cfe,
	0xbe832dd4,
	0xb78e26da,
	0xac993bc8,
	0xa59430c6,
	0xd2df599c,
	0xdbd25292,
	0xc0c54f80,
	0xc9c8448e,
	0xf6eb75a4,
	0xffe67eaa,
	0xe4f163b8,
	0xedfc68b6,
	0xa67b10c,
	57326082,
	410887952,
	292596766,
	777231668,
	660510266,
	0x3c498b28,
	893681702,
	0x420fe97c,
	0x4b02e272,
	0x5015ff60,
	0x5918f46e,
	0x663bc544,
	0x6f36ce4a,
	0x7421d358,
	0x7d2cd856,
	0xa10c7a37,
	0xa8017139,
	0xb3166c2b,
	0xba1b6725,
	0x8538560f,
	0x8c355d01,
	0x97224013,
	0x9e2f4b1d,
	0xe9642247,
	0xe0692949,
	0xfb7e345b,
	0xf2733f55,
	0xcd500e7f,
	0xc45d0571,
	0xdf4a1863,
	0xd647136d,
	836553431,
	953270745,
	600235211,
	718002117,
	367585007,
	484830689,
	0x7f2f0f3,
	0xefffbfd,
	0x79b492a7,
	0x70b999a9,
	0x6bae84bb,
	0x62a38fb5,
	0x5d80be9f,
	0x548db591,
	0x4f9aa883,
	0x4697a38d
];
function convertToInt32(bytes) {
	const result = [];
	for (let i = 0; i < bytes.length; i += 4) result.push(bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3]);
	return result;
}
var AES = class AES {
	get key() {
		return __classPrivateFieldGet$2(this, _AES_key, "f").slice();
	}
	constructor(key) {
		_AES_key.set(this, void 0);
		_AES_Kd.set(this, void 0);
		_AES_Ke.set(this, void 0);
		if (!(this instanceof AES)) throw Error("AES must be instanitated with `new`");
		__classPrivateFieldSet$2(this, _AES_key, new Uint8Array(key), "f");
		const rounds = numberOfRounds[this.key.length];
		if (rounds == null) throw new TypeError("invalid key size (must be 16, 24 or 32 bytes)");
		__classPrivateFieldSet$2(this, _AES_Ke, [], "f");
		__classPrivateFieldSet$2(this, _AES_Kd, [], "f");
		for (let i = 0; i <= rounds; i++) {
			__classPrivateFieldGet$2(this, _AES_Ke, "f").push([
				0,
				0,
				0,
				0
			]);
			__classPrivateFieldGet$2(this, _AES_Kd, "f").push([
				0,
				0,
				0,
				0
			]);
		}
		const roundKeyCount = (rounds + 1) * 4;
		const KC = this.key.length / 4;
		const tk = convertToInt32(this.key);
		let index;
		for (let i = 0; i < KC; i++) {
			index = i >> 2;
			__classPrivateFieldGet$2(this, _AES_Ke, "f")[index][i % 4] = tk[i];
			__classPrivateFieldGet$2(this, _AES_Kd, "f")[rounds - index][i % 4] = tk[i];
		}
		let rconpointer = 0;
		let t = KC, tt;
		while (t < roundKeyCount) {
			tt = tk[KC - 1];
			tk[0] ^= S[tt >> 16 & 255] << 24 ^ S[tt >> 8 & 255] << 16 ^ S[tt & 255] << 8 ^ S[tt >> 24 & 255] ^ rcon[rconpointer] << 24;
			rconpointer += 1;
			if (KC != 8) for (let i = 1; i < KC; i++) tk[i] ^= tk[i - 1];
			else {
				for (let i = 1; i < KC / 2; i++) tk[i] ^= tk[i - 1];
				tt = tk[KC / 2 - 1];
				tk[KC / 2] ^= S[tt & 255] ^ S[tt >> 8 & 255] << 8 ^ S[tt >> 16 & 255] << 16 ^ S[tt >> 24 & 255] << 24;
				for (let i = KC / 2 + 1; i < KC; i++) tk[i] ^= tk[i - 1];
			}
			let i = 0, r, c;
			while (i < KC && t < roundKeyCount) {
				r = t >> 2;
				c = t % 4;
				__classPrivateFieldGet$2(this, _AES_Ke, "f")[r][c] = tk[i];
				__classPrivateFieldGet$2(this, _AES_Kd, "f")[rounds - r][c] = tk[i++];
				t++;
			}
		}
		for (let r = 1; r < rounds; r++) for (let c = 0; c < 4; c++) {
			tt = __classPrivateFieldGet$2(this, _AES_Kd, "f")[r][c];
			__classPrivateFieldGet$2(this, _AES_Kd, "f")[r][c] = U1[tt >> 24 & 255] ^ U2[tt >> 16 & 255] ^ U3[tt >> 8 & 255] ^ U4[tt & 255];
		}
	}
	encrypt(plaintext) {
		if (plaintext.length != 16) throw new TypeError("invalid plaintext size (must be 16 bytes)");
		const rounds = __classPrivateFieldGet$2(this, _AES_Ke, "f").length - 1;
		const a = [
			0,
			0,
			0,
			0
		];
		let t = convertToInt32(plaintext);
		for (let i = 0; i < 4; i++) t[i] ^= __classPrivateFieldGet$2(this, _AES_Ke, "f")[0][i];
		for (let r = 1; r < rounds; r++) {
			for (let i = 0; i < 4; i++) a[i] = T1[t[i] >> 24 & 255] ^ T2[t[(i + 1) % 4] >> 16 & 255] ^ T3[t[(i + 2) % 4] >> 8 & 255] ^ T4[t[(i + 3) % 4] & 255] ^ __classPrivateFieldGet$2(this, _AES_Ke, "f")[r][i];
			t = a.slice();
		}
		const result = /* @__PURE__ */ new Uint8Array(16);
		let tt = 0;
		for (let i = 0; i < 4; i++) {
			tt = __classPrivateFieldGet$2(this, _AES_Ke, "f")[rounds][i];
			result[4 * i] = (S[t[i] >> 24 & 255] ^ tt >> 24) & 255;
			result[4 * i + 1] = (S[t[(i + 1) % 4] >> 16 & 255] ^ tt >> 16) & 255;
			result[4 * i + 2] = (S[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
			result[4 * i + 3] = (S[t[(i + 3) % 4] & 255] ^ tt) & 255;
		}
		return result;
	}
	decrypt(ciphertext) {
		if (ciphertext.length != 16) throw new TypeError("invalid ciphertext size (must be 16 bytes)");
		const rounds = __classPrivateFieldGet$2(this, _AES_Kd, "f").length - 1;
		const a = [
			0,
			0,
			0,
			0
		];
		let t = convertToInt32(ciphertext);
		for (let i = 0; i < 4; i++) t[i] ^= __classPrivateFieldGet$2(this, _AES_Kd, "f")[0][i];
		for (let r = 1; r < rounds; r++) {
			for (let i = 0; i < 4; i++) a[i] = T5[t[i] >> 24 & 255] ^ T6[t[(i + 3) % 4] >> 16 & 255] ^ T7[t[(i + 2) % 4] >> 8 & 255] ^ T8[t[(i + 1) % 4] & 255] ^ __classPrivateFieldGet$2(this, _AES_Kd, "f")[r][i];
			t = a.slice();
		}
		const result = /* @__PURE__ */ new Uint8Array(16);
		let tt = 0;
		for (let i = 0; i < 4; i++) {
			tt = __classPrivateFieldGet$2(this, _AES_Kd, "f")[rounds][i];
			result[4 * i] = (Si[t[i] >> 24 & 255] ^ tt >> 24) & 255;
			result[4 * i + 1] = (Si[t[(i + 3) % 4] >> 16 & 255] ^ tt >> 16) & 255;
			result[4 * i + 2] = (Si[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
			result[4 * i + 3] = (Si[t[(i + 1) % 4] & 255] ^ tt) & 255;
		}
		return result;
	}
};
_AES_key = /* @__PURE__ */ new WeakMap(), _AES_Kd = /* @__PURE__ */ new WeakMap(), _AES_Ke = /* @__PURE__ */ new WeakMap();
// node_modules/.pnpm/aes-js@4.0.0-beta.5/node_modules/aes-js/lib.esm/mode.js
var ModeOfOperation = class {
	constructor(name, key, cls) {
		if (cls && !(this instanceof cls)) throw new Error(`${name} must be instantiated with "new"`);
		Object.defineProperties(this, {
			aes: {
				enumerable: true,
				value: new AES(key)
			},
			name: {
				enumerable: true,
				value: name
			}
		});
	}
};
// node_modules/.pnpm/aes-js@4.0.0-beta.5/node_modules/aes-js/lib.esm/mode-cbc.js
var __classPrivateFieldSet$1 = (0, function(receiver, state, value, kind, f) {
	if (kind === "m") throw new TypeError("Private method is not writable");
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
	return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
});
var __classPrivateFieldGet$1 = (0, function(receiver, state, kind, f) {
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
	return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
});
var _CBC_iv;
var _CBC_lastBlock;
var CBC = class CBC extends ModeOfOperation {
	constructor(key, iv) {
		super("ECC", key, CBC);
		_CBC_iv.set(this, void 0);
		_CBC_lastBlock.set(this, void 0);
		if (iv) {
			if (iv.length % 16) throw new TypeError("invalid iv size (must be 16 bytes)");
			__classPrivateFieldSet$1(this, _CBC_iv, new Uint8Array(iv), "f");
		} else __classPrivateFieldSet$1(this, _CBC_iv, /* @__PURE__ */ new Uint8Array(16), "f");
		__classPrivateFieldSet$1(this, _CBC_lastBlock, this.iv, "f");
	}
	get iv() {
		return new Uint8Array(__classPrivateFieldGet$1(this, _CBC_iv, "f"));
	}
	encrypt(plaintext) {
		if (plaintext.length % 16) throw new TypeError("invalid plaintext size (must be multiple of 16 bytes)");
		const ciphertext = new Uint8Array(plaintext.length);
		for (let i = 0; i < plaintext.length; i += 16) {
			for (let j = 0; j < 16; j++) __classPrivateFieldGet$1(this, _CBC_lastBlock, "f")[j] ^= plaintext[i + j];
			__classPrivateFieldSet$1(this, _CBC_lastBlock, this.aes.encrypt(__classPrivateFieldGet$1(this, _CBC_lastBlock, "f")), "f");
			ciphertext.set(__classPrivateFieldGet$1(this, _CBC_lastBlock, "f"), i);
		}
		return ciphertext;
	}
	decrypt(ciphertext) {
		if (ciphertext.length % 16) throw new TypeError("invalid ciphertext size (must be multiple of 16 bytes)");
		const plaintext = new Uint8Array(ciphertext.length);
		for (let i = 0; i < ciphertext.length; i += 16) {
			const block = this.aes.decrypt(ciphertext.subarray(i, i + 16));
			for (let j = 0; j < 16; j++) {
				plaintext[i + j] = block[j] ^ __classPrivateFieldGet$1(this, _CBC_lastBlock, "f")[j];
				__classPrivateFieldGet$1(this, _CBC_lastBlock, "f")[j] = ciphertext[i + j];
			}
		}
		return plaintext;
	}
};
_CBC_iv = /* @__PURE__ */ new WeakMap(), _CBC_lastBlock = /* @__PURE__ */ new WeakMap();
// node_modules/.pnpm/aes-js@4.0.0-beta.5/node_modules/aes-js/lib.esm/mode-ctr.js
var __classPrivateFieldSet = (0, function(receiver, state, value, kind, f) {
	if (kind === "m") throw new TypeError("Private method is not writable");
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
	return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
});
var __classPrivateFieldGet = (0, function(receiver, state, kind, f) {
	if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
	if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
	return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
});
var _CTR_remaining;
var _CTR_remainingIndex;
var _CTR_counter;
var CTR = class CTR extends ModeOfOperation {
	constructor(key, initialValue) {
		super("CTR", key, CTR);
		_CTR_remaining.set(this, void 0);
		_CTR_remainingIndex.set(this, void 0);
		_CTR_counter.set(this, void 0);
		__classPrivateFieldSet(this, _CTR_counter, /* @__PURE__ */ new Uint8Array(16), "f");
		__classPrivateFieldGet(this, _CTR_counter, "f").fill(0);
		__classPrivateFieldSet(this, _CTR_remaining, __classPrivateFieldGet(this, _CTR_counter, "f"), "f");
		__classPrivateFieldSet(this, _CTR_remainingIndex, 16, "f");
		if (initialValue == null) initialValue = 1;
		if (typeof initialValue === "number") this.setCounterValue(initialValue);
		else this.setCounterBytes(initialValue);
	}
	get counter() {
		return new Uint8Array(__classPrivateFieldGet(this, _CTR_counter, "f"));
	}
	setCounterValue(value) {
		if (!Number.isInteger(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) throw new TypeError("invalid counter initial integer value");
		for (let index = 15; index >= 0; --index) {
			__classPrivateFieldGet(this, _CTR_counter, "f")[index] = value % 256;
			value = Math.floor(value / 256);
		}
	}
	setCounterBytes(value) {
		if (value.length !== 16) throw new TypeError("invalid counter initial Uint8Array value length");
		__classPrivateFieldGet(this, _CTR_counter, "f").set(value);
	}
	increment() {
		for (let i = 15; i >= 0; i--) if (__classPrivateFieldGet(this, _CTR_counter, "f")[i] === 255) __classPrivateFieldGet(this, _CTR_counter, "f")[i] = 0;
		else {
			__classPrivateFieldGet(this, _CTR_counter, "f")[i]++;
			break;
		}
	}
	encrypt(plaintext) {
		var _a, _b;
		const crypttext = new Uint8Array(plaintext);
		for (let i = 0; i < crypttext.length; i++) {
			if (__classPrivateFieldGet(this, _CTR_remainingIndex, "f") === 16) {
				__classPrivateFieldSet(this, _CTR_remaining, this.aes.encrypt(__classPrivateFieldGet(this, _CTR_counter, "f")), "f");
				__classPrivateFieldSet(this, _CTR_remainingIndex, 0, "f");
				this.increment();
			}
			crypttext[i] ^= __classPrivateFieldGet(this, _CTR_remaining, "f")[__classPrivateFieldSet(this, _CTR_remainingIndex, (_b = __classPrivateFieldGet(this, _CTR_remainingIndex, "f"), _a = _b++, _b), "f"), _a];
		}
		return crypttext;
	}
	decrypt(ciphertext) {
		return this.encrypt(ciphertext);
	}
};
_CTR_remaining = /* @__PURE__ */ new WeakMap(), _CTR_remainingIndex = /* @__PURE__ */ new WeakMap(), _CTR_counter = /* @__PURE__ */ new WeakMap();
// node_modules/.pnpm/aes-js@4.0.0-beta.5/node_modules/aes-js/lib.esm/padding.js
function pkcs7Strip(data) {
	if (data.length < 16) throw new TypeError("PKCS#7 invalid length");
	const padder = data[data.length - 1];
	if (padder > 16) throw new TypeError("PKCS#7 padding byte out of range");
	const length = data.length - padder;
	for (let i = 0; i < padder; i++) if (data[length + i] !== padder) throw new TypeError("PKCS#7 invalid padding byte");
	return new Uint8Array(data.subarray(0, length));
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/utils.js
/**
*  @_ignore
*/
function looseArrayify(hexString) {
	if (typeof hexString === "string" && !hexString.startsWith("0x")) hexString = "0x" + hexString;
	return getBytesCopy(hexString);
}
function zpad$1(value, length) {
	value = String(value);
	while (value.length < length) value = "0" + value;
	return value;
}
function getPassword(password) {
	if (typeof password === "string") return toUtf8Bytes(password, "NFKC");
	return getBytesCopy(password);
}
function spelunk(object, _path) {
	const match = _path.match(/^([a-z0-9$_.-]*)(:([a-z]+))?(!)?$/i);
	assertArgument(match != null, "invalid path", "path", _path);
	const path = match[1];
	const type = match[3];
	const reqd = match[4] === "!";
	let cur = object;
	for (const comp of path.toLowerCase().split(".")) {
		if (Array.isArray(cur)) {
			if (!comp.match(/^[0-9]+$/)) break;
			cur = cur[parseInt(comp)];
		} else if (typeof cur === "object") {
			let found = null;
			for (const key in cur) if (key.toLowerCase() === comp) {
				found = cur[key];
				break;
			}
			cur = found;
		} else cur = null;
		if (cur == null) break;
	}
	assertArgument(!reqd || cur != null, "missing required value", "path", path);
	if (type && cur != null) {
		if (type === "int") {
			if (typeof cur === "string" && cur.match(/^-?[0-9]+$/)) return parseInt(cur);
			else if (Number.isSafeInteger(cur)) return cur;
		}
		if (type === "number") {
			if (typeof cur === "string" && cur.match(/^-?[0-9.]*$/)) return parseFloat(cur);
		}
		if (type === "data") {
			if (typeof cur === "string") return looseArrayify(cur);
		}
		if (type === "array" && Array.isArray(cur)) return cur;
		if (type === typeof cur) return cur;
		assertArgument(false, `wrong type found for ${type} `, "path", path);
	}
	return cur;
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/json-keystore.js
/**
*  The JSON Wallet formats allow a simple way to store the private
*  keys needed in Ethereum along with related information and allows
*  for extensible forms of encryption.
*
*  These utilities facilitate decrypting and encrypting the most common
*  JSON Wallet formats.
*
*  @_subsection: api/wallet:JSON Wallets  [json-wallets]
*/
const defaultPath$1 = "m/44'/60'/0'/0/0";
/**
*  Returns true if %%json%% is a valid JSON Keystore Wallet.
*/
function isKeystoreJson(json) {
	try {
		const data = JSON.parse(json);
		if ((data.version != null ? parseInt(data.version) : 0) === 3) return true;
	} catch (error) {}
	return false;
}
function decrypt(data, key, ciphertext) {
	if (spelunk(data, "crypto.cipher:string") === "aes-128-ctr") return hexlify(new CTR(key, spelunk(data, "crypto.cipherparams.iv:data!")).decrypt(ciphertext));
	assert(false, "unsupported cipher", "UNSUPPORTED_OPERATION", { operation: "decrypt" });
}
function getAccount(data, _key) {
	const key = getBytes(_key);
	const ciphertext = spelunk(data, "crypto.ciphertext:data!");
	assertArgument(hexlify(keccak256(concat([key.slice(16, 32), ciphertext]))).substring(2) === spelunk(data, "crypto.mac:string!").toLowerCase(), "incorrect password", "password", "[ REDACTED ]");
	const privateKey = decrypt(data, key.slice(0, 16), ciphertext);
	const address = computeAddress(privateKey);
	if (data.address) {
		let check = data.address.toLowerCase();
		if (!check.startsWith("0x")) check = "0x" + check;
		assertArgument(getAddress(check) === address, "keystore address/privateKey mismatch", "address", data.address);
	}
	const account = {
		address,
		privateKey
	};
	if (spelunk(data, "x-ethers.version:string") === "0.1") {
		const mnemonicKey = key.slice(32, 64);
		const mnemonicCiphertext = spelunk(data, "x-ethers.mnemonicCiphertext:data!");
		const mnemonicAesCtr = new CTR(mnemonicKey, spelunk(data, "x-ethers.mnemonicCounter:data!"));
		account.mnemonic = {
			path: spelunk(data, "x-ethers.path:string") || defaultPath$1,
			locale: spelunk(data, "x-ethers.locale:string") || "en",
			entropy: hexlify(getBytes(mnemonicAesCtr.decrypt(mnemonicCiphertext)))
		};
	}
	return account;
}
function getDecryptKdfParams(data) {
	const kdf = spelunk(data, "crypto.kdf:string");
	if (kdf && typeof kdf === "string") {
		if (kdf.toLowerCase() === "scrypt") {
			const salt = spelunk(data, "crypto.kdfparams.salt:data!");
			const N = spelunk(data, "crypto.kdfparams.n:int!");
			const r = spelunk(data, "crypto.kdfparams.r:int!");
			const p = spelunk(data, "crypto.kdfparams.p:int!");
			assertArgument(N > 0 && (N & N - 1) === 0, "invalid kdf.N", "kdf.N", N);
			assertArgument(r > 0 && p > 0, "invalid kdf", "kdf", kdf);
			const dkLen = spelunk(data, "crypto.kdfparams.dklen:int!");
			assertArgument(dkLen === 32, "invalid kdf.dklen", "kdf.dflen", dkLen);
			return {
				name: "scrypt",
				salt,
				N,
				r,
				p,
				dkLen: 64
			};
		} else if (kdf.toLowerCase() === "pbkdf2") {
			const salt = spelunk(data, "crypto.kdfparams.salt:data!");
			const prf = spelunk(data, "crypto.kdfparams.prf:string!");
			const algorithm = prf.split("-").pop();
			assertArgument(algorithm === "sha256" || algorithm === "sha512", "invalid kdf.pdf", "kdf.pdf", prf);
			const count = spelunk(data, "crypto.kdfparams.c:int!");
			const dkLen = spelunk(data, "crypto.kdfparams.dklen:int!");
			assertArgument(dkLen === 32, "invalid kdf.dklen", "kdf.dklen", dkLen);
			return {
				name: "pbkdf2",
				salt,
				count,
				dkLen,
				algorithm
			};
		}
	}
	assertArgument(false, "unsupported key-derivation function", "kdf", kdf);
}
/**
*  Returns the account details for the JSON Keystore Wallet %%json%%
*  using %%password%%.
*
*  It is preferred to use the [async version](decryptKeystoreJson)
*  instead, which allows a [[ProgressCallback]] to keep the user informed
*  as to the decryption status.
*
*  This method will block the event loop (freezing all UI) until decryption
*  is complete, which can take quite some time, depending on the wallet
*  paramters and platform.
*/
function decryptKeystoreJsonSync(json, _password) {
	const data = JSON.parse(json);
	const password = getPassword(_password);
	const params = getDecryptKdfParams(data);
	if (params.name === "pbkdf2") {
		const { salt, count, dkLen, algorithm } = params;
		return getAccount(data, pbkdf2(password, salt, count, dkLen, algorithm));
	}
	assert(params.name === "scrypt", "cannot be reached", "UNKNOWN_ERROR", { params });
	const { salt, N, r, p, dkLen } = params;
	return getAccount(data, scryptSync(password, salt, N, r, p, dkLen));
}
function stall$1(duration) {
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve();
		}, duration);
	});
}
/**
*  Resolves to the decrypted JSON Keystore Wallet %%json%% using the
*  %%password%%.
*
*  If provided, %%progress%% will be called periodically during the
*  decrpytion to provide feedback, and if the function returns
*  ``false`` will halt decryption.
*
*  The %%progressCallback%% will **always** receive ``0`` before
*  decryption begins and ``1`` when complete.
*/
async function decryptKeystoreJson(json, _password, progress) {
	const data = JSON.parse(json);
	const password = getPassword(_password);
	const params = getDecryptKdfParams(data);
	if (params.name === "pbkdf2") {
		if (progress) {
			progress(0);
			await stall$1(0);
		}
		const { salt, count, dkLen, algorithm } = params;
		const key = pbkdf2(password, salt, count, dkLen, algorithm);
		if (progress) {
			progress(1);
			await stall$1(0);
		}
		return getAccount(data, key);
	}
	assert(params.name === "scrypt", "cannot be reached", "UNKNOWN_ERROR", { params });
	const { salt, N, r, p, dkLen } = params;
	return getAccount(data, await scrypt(password, salt, N, r, p, dkLen, progress));
}
function getEncryptKdfParams(options) {
	const salt = options.salt != null ? getBytes(options.salt, "options.salt") : randomBytes(32);
	let N = 1 << 17, r = 8, p = 1;
	if (options.scrypt) {
		if (options.scrypt.N) N = options.scrypt.N;
		if (options.scrypt.r) r = options.scrypt.r;
		if (options.scrypt.p) p = options.scrypt.p;
	}
	assertArgument(typeof N === "number" && N > 0 && Number.isSafeInteger(N) && (BigInt(N) & BigInt(N - 1)) === BigInt(0), "invalid scrypt N parameter", "options.N", N);
	assertArgument(typeof r === "number" && r > 0 && Number.isSafeInteger(r), "invalid scrypt r parameter", "options.r", r);
	assertArgument(typeof p === "number" && p > 0 && Number.isSafeInteger(p), "invalid scrypt p parameter", "options.p", p);
	return {
		name: "scrypt",
		dkLen: 32,
		salt,
		N,
		r,
		p
	};
}
function _encryptKeystore(key, kdf, account, options) {
	const privateKey = getBytes(account.privateKey, "privateKey");
	const iv = options.iv != null ? getBytes(options.iv, "options.iv") : randomBytes(16);
	assertArgument(iv.length === 16, "invalid options.iv length", "options.iv", options.iv);
	const uuidRandom = options.uuid != null ? getBytes(options.uuid, "options.uuid") : randomBytes(16);
	assertArgument(uuidRandom.length === 16, "invalid options.uuid length", "options.uuid", options.iv);
	const derivedKey = key.slice(0, 16);
	const macPrefix = key.slice(16, 32);
	const ciphertext = getBytes(new CTR(derivedKey, iv).encrypt(privateKey));
	const mac = keccak256(concat([macPrefix, ciphertext]));
	const data = {
		address: account.address.substring(2).toLowerCase(),
		id: uuidV4(uuidRandom),
		version: 3,
		Crypto: {
			cipher: "aes-128-ctr",
			cipherparams: { iv: hexlify(iv).substring(2) },
			ciphertext: hexlify(ciphertext).substring(2),
			kdf: "scrypt",
			kdfparams: {
				salt: hexlify(kdf.salt).substring(2),
				n: kdf.N,
				dklen: 32,
				p: kdf.p,
				r: kdf.r
			},
			mac: mac.substring(2)
		}
	};
	if (account.mnemonic) {
		const client = options.client != null ? options.client : `ethers/${version}`;
		const path = account.mnemonic.path || defaultPath$1;
		const locale = account.mnemonic.locale || "en";
		const mnemonicKey = key.slice(32, 64);
		const entropy = getBytes(account.mnemonic.entropy, "account.mnemonic.entropy");
		const mnemonicIv = randomBytes(16);
		const mnemonicCiphertext = getBytes(new CTR(mnemonicKey, mnemonicIv).encrypt(entropy));
		const now = /* @__PURE__ */ new Date();
		data["x-ethers"] = {
			client,
			gethFilename: "UTC--" + (now.getUTCFullYear() + "-" + zpad$1(now.getUTCMonth() + 1, 2) + "-" + zpad$1(now.getUTCDate(), 2) + "T" + zpad$1(now.getUTCHours(), 2) + "-" + zpad$1(now.getUTCMinutes(), 2) + "-" + zpad$1(now.getUTCSeconds(), 2) + ".0Z") + "--" + data.address,
			path,
			locale,
			mnemonicCounter: hexlify(mnemonicIv).substring(2),
			mnemonicCiphertext: hexlify(mnemonicCiphertext).substring(2),
			version: "0.1"
		};
	}
	return JSON.stringify(data);
}
/**
*  Return the JSON Keystore Wallet for %%account%% encrypted with
*  %%password%%.
*
*  The %%options%% can be used to tune the password-based key
*  derivation function parameters, explicitly set the random values
*  used. Any provided [[ProgressCallback]] is ignord.
*/
function encryptKeystoreJsonSync(account, password, options) {
	if (options == null) options = {};
	const passwordBytes = getPassword(password);
	const kdf = getEncryptKdfParams(options);
	return _encryptKeystore(getBytes(scryptSync(passwordBytes, kdf.salt, kdf.N, kdf.r, kdf.p, 64)), kdf, account, options);
}
/**
*  Resolved to the JSON Keystore Wallet for %%account%% encrypted
*  with %%password%%.
*
*  The %%options%% can be used to tune the password-based key
*  derivation function parameters, explicitly set the random values
*  used and provide a [[ProgressCallback]] to receive periodic updates
*  on the completion status..
*/
async function encryptKeystoreJson(account, password, options) {
	if (options == null) options = {};
	const passwordBytes = getPassword(password);
	const kdf = getEncryptKdfParams(options);
	return _encryptKeystore(getBytes(await scrypt(passwordBytes, kdf.salt, kdf.N, kdf.r, kdf.p, 64, options.progressCallback)), kdf, account, options);
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/hdwallet.js
/**
*  Explain HD Wallets..
*
*  @_subsection: api/wallet:HD Wallets  [hd-wallets]
*/
/**
*  The default derivation path for Ethereum HD Nodes. (i.e. ``"m/44'/60'/0'/0/0"``)
*/
const defaultPath = "m/44'/60'/0'/0/0";
const MasterSecret = new Uint8Array([
	66,
	105,
	116,
	99,
	111,
	105,
	110,
	32,
	115,
	101,
	101,
	100
]);
const HardenedBit = 0x80000000;
const N = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
const Nibbles = "0123456789abcdef";
function zpad(value, length) {
	let result = "";
	while (value) {
		result = Nibbles[value % 16] + result;
		value = Math.trunc(value / 16);
	}
	while (result.length < length * 2) result = "0" + result;
	return "0x" + result;
}
function encodeBase58Check(_value) {
	const value = getBytes(_value);
	return encodeBase58(concat([value, dataSlice(sha256(sha256(value)), 0, 4)]));
}
const _guard = {};
function ser_I(index, chainCode, publicKey, privateKey) {
	const data = /* @__PURE__ */ new Uint8Array(37);
	if (index & HardenedBit) {
		assert(privateKey != null, "cannot derive child of neutered node", "UNSUPPORTED_OPERATION", { operation: "deriveChild" });
		data.set(getBytes(privateKey), 1);
	} else data.set(getBytes(publicKey));
	for (let i = 24; i >= 0; i -= 8) data[33 + (i >> 3)] = index >> 24 - i & 255;
	const I = getBytes(computeHmac("sha512", chainCode, data));
	return {
		IL: I.slice(0, 32),
		IR: I.slice(32)
	};
}
function derivePath(node, path) {
	const components = path.split("/");
	assertArgument(components.length > 0, "invalid path", "path", path);
	if (components[0] === "m") {
		assertArgument(node.depth === 0, `cannot derive root path (i.e. path starting with "m/") for a node at non-zero depth ${node.depth}`, "path", path);
		components.shift();
	}
	let result = node;
	for (let i = 0; i < components.length; i++) {
		const component = components[i];
		if (component.match(/^[0-9]+'$/)) {
			const index = parseInt(component.substring(0, component.length - 1));
			assertArgument(index < HardenedBit, "invalid path index", `path[${i}]`, component);
			result = result.deriveChild(HardenedBit + index);
		} else if (component.match(/^[0-9]+$/)) {
			const index = parseInt(component);
			assertArgument(index < HardenedBit, "invalid path index", `path[${i}]`, component);
			result = result.deriveChild(index);
		} else assertArgument(false, "invalid path component", `path[${i}]`, component);
	}
	return result;
}
/**
*  An **HDNodeWallet** is a [[Signer]] backed by the private key derived
*  from an HD Node using the [[link-bip-32]] stantard.
*
*  An HD Node forms a hierarchal structure with each HD Node having a
*  private key and the ability to derive child HD Nodes, defined by
*  a path indicating the index of each child.
*/
var HDNodeWallet = class HDNodeWallet extends BaseWallet {
	/**
	*  The compressed public key.
	*/
	publicKey;
	/**
	*  The fingerprint.
	*
	*  A fingerprint allows quick qay to detect parent and child nodes,
	*  but developers should be prepared to deal with collisions as it
	*  is only 4 bytes.
	*/
	fingerprint;
	/**
	*  The parent fingerprint.
	*/
	parentFingerprint;
	/**
	*  The mnemonic used to create this HD Node, if available.
	*
	*  Sources such as extended keys do not encode the mnemonic, in
	*  which case this will be ``null``.
	*/
	mnemonic;
	/**
	*  The chaincode, which is effectively a public key used
	*  to derive children.
	*/
	chainCode;
	/**
	*  The derivation path of this wallet.
	*
	*  Since extended keys do not provide full path details, this
	*  may be ``null``, if instantiated from a source that does not
	*  encode it.
	*/
	path;
	/**
	*  The child index of this wallet. Values over ``2 *\* 31`` indicate
	*  the node is hardened.
	*/
	index;
	/**
	*  The depth of this wallet, which is the number of components
	*  in its path.
	*/
	depth;
	/**
	*  @private
	*/
	constructor(guard, signingKey, parentFingerprint, chainCode, path, index, depth, mnemonic, provider) {
		super(signingKey, provider);
		assertPrivate(guard, _guard, "HDNodeWallet");
		defineProperties(this, { publicKey: signingKey.compressedPublicKey });
		const fingerprint = dataSlice(ripemd160(sha256(this.publicKey)), 0, 4);
		defineProperties(this, {
			parentFingerprint,
			fingerprint,
			chainCode,
			path,
			index,
			depth
		});
		defineProperties(this, { mnemonic });
	}
	connect(provider) {
		return new HDNodeWallet(_guard, this.signingKey, this.parentFingerprint, this.chainCode, this.path, this.index, this.depth, this.mnemonic, provider);
	}
	#account() {
		const account = {
			address: this.address,
			privateKey: this.privateKey
		};
		const m = this.mnemonic;
		if (this.path && m && m.wordlist.locale === "en" && m.password === "") account.mnemonic = {
			path: this.path,
			locale: "en",
			entropy: m.entropy
		};
		return account;
	}
	/**
	*  Resolves to a [JSON Keystore Wallet](json-wallets) encrypted with
	*  %%password%%.
	*
	*  If %%progressCallback%% is specified, it will receive periodic
	*  updates as the encryption process progreses.
	*/
	async encrypt(password, progressCallback) {
		return await encryptKeystoreJson(this.#account(), password, { progressCallback });
	}
	/**
	*  Returns a [JSON Keystore Wallet](json-wallets) encryped with
	*  %%password%%.
	*
	*  It is preferred to use the [async version](encrypt) instead,
	*  which allows a [[ProgressCallback]] to keep the user informed.
	*
	*  This method will block the event loop (freezing all UI) until
	*  it is complete, which may be a non-trivial duration.
	*/
	encryptSync(password) {
		return encryptKeystoreJsonSync(this.#account(), password);
	}
	/**
	*  The extended key.
	*
	*  This key will begin with the prefix ``xpriv`` and can be used to
	*  reconstruct this HD Node to derive its children.
	*/
	get extendedKey() {
		assert(this.depth < 256, "Depth too deep", "UNSUPPORTED_OPERATION", { operation: "extendedKey" });
		return encodeBase58Check(concat([
			"0x0488ADE4",
			zpad(this.depth, 1),
			this.parentFingerprint,
			zpad(this.index, 4),
			this.chainCode,
			concat(["0x00", this.privateKey])
		]));
	}
	/**
	*  Returns true if this wallet has a path, providing a Type Guard
	*  that the path is non-null.
	*/
	hasPath() {
		return this.path != null;
	}
	/**
	*  Returns a neutered HD Node, which removes the private details
	*  of an HD Node.
	*
	*  A neutered node has no private key, but can be used to derive
	*  child addresses and other public data about the HD Node.
	*/
	neuter() {
		return new HDNodeVoidWallet(_guard, this.address, this.publicKey, this.parentFingerprint, this.chainCode, this.path, this.index, this.depth, this.provider);
	}
	/**
	*  Return the child for %%index%%.
	*/
	deriveChild(_index) {
		const index = getNumber(_index, "index");
		assertArgument(index <= 0xffffffff, "invalid index", "index", index);
		let path = this.path;
		if (path) {
			path += "/" + (index & 0x7fffffff);
			if (index & HardenedBit) path += "'";
		}
		const { IR, IL } = ser_I(index, this.chainCode, this.publicKey, this.privateKey);
		const ki = new SigningKey(toBeHex((toBigInt(IL) + BigInt(this.privateKey)) % N, 32));
		return new HDNodeWallet(_guard, ki, this.fingerprint, hexlify(IR), path, index, this.depth + 1, this.mnemonic, this.provider);
	}
	/**
	*  Return the HDNode for %%path%% from this node.
	*/
	derivePath(path) {
		return derivePath(this, path);
	}
	static #fromSeed(_seed, mnemonic) {
		assertArgument(isBytesLike(_seed), "invalid seed", "seed", "[REDACTED]");
		const seed = getBytes(_seed, "seed");
		assertArgument(seed.length >= 16 && seed.length <= 64, "invalid seed", "seed", "[REDACTED]");
		const I = getBytes(computeHmac("sha512", MasterSecret, seed));
		const signingKey = new SigningKey(hexlify(I.slice(0, 32)));
		return new HDNodeWallet(_guard, signingKey, "0x00000000", hexlify(I.slice(32)), "m", 0, 0, mnemonic, null);
	}
	/**
	*  Creates a new HD Node from %%extendedKey%%.
	*
	*  If the %%extendedKey%% will either have a prefix or ``xpub`` or
	*  ``xpriv``, returning a neutered HD Node ([[HDNodeVoidWallet]])
	*  or full HD Node ([[HDNodeWallet) respectively.
	*/
	static fromExtendedKey(extendedKey) {
		const bytes = toBeArray(decodeBase58(extendedKey));
		assertArgument(bytes.length === 82 || encodeBase58Check(bytes.slice(0, 78)) === extendedKey, "invalid extended key", "extendedKey", "[ REDACTED ]");
		const depth = bytes[4];
		const parentFingerprint = hexlify(bytes.slice(5, 9));
		const index = parseInt(hexlify(bytes.slice(9, 13)).substring(2), 16);
		const chainCode = hexlify(bytes.slice(13, 45));
		const key = bytes.slice(45, 78);
		switch (hexlify(bytes.slice(0, 4))) {
			case "0x0488b21e":
			case "0x043587cf": {
				const publicKey = hexlify(key);
				return new HDNodeVoidWallet(_guard, computeAddress(publicKey), publicKey, parentFingerprint, chainCode, null, index, depth, null);
			}
			case "0x0488ade4":
			case "0x04358394 ":
				if (key[0] !== 0) break;
				return new HDNodeWallet(_guard, new SigningKey(key.slice(1)), parentFingerprint, chainCode, null, index, depth, null, null);
		}
		assertArgument(false, "invalid extended key prefix", "extendedKey", "[ REDACTED ]");
	}
	/**
	*  Creates a new random HDNode.
	*/
	static createRandom(password, path, wordlist) {
		if (password == null) password = "";
		if (path == null) path = defaultPath;
		if (wordlist == null) wordlist = LangEn.wordlist();
		const mnemonic = Mnemonic.fromEntropy(randomBytes(16), password, wordlist);
		return HDNodeWallet.#fromSeed(mnemonic.computeSeed(), mnemonic).derivePath(path);
	}
	/**
	*  Create an HD Node from %%mnemonic%%.
	*/
	static fromMnemonic(mnemonic, path) {
		if (!path) path = defaultPath;
		return HDNodeWallet.#fromSeed(mnemonic.computeSeed(), mnemonic).derivePath(path);
	}
	/**
	*  Creates an HD Node from a mnemonic %%phrase%%.
	*/
	static fromPhrase(phrase, password, path, wordlist) {
		if (password == null) password = "";
		if (path == null) path = defaultPath;
		if (wordlist == null) wordlist = LangEn.wordlist();
		const mnemonic = Mnemonic.fromPhrase(phrase, password, wordlist);
		return HDNodeWallet.#fromSeed(mnemonic.computeSeed(), mnemonic).derivePath(path);
	}
	/**
	*  Creates an HD Node from a %%seed%%.
	*/
	static fromSeed(seed) {
		return HDNodeWallet.#fromSeed(seed, null);
	}
};
/**
*  A **HDNodeVoidWallet** cannot sign, but provides access to
*  the children nodes of a [[link-bip-32]] HD wallet addresses.
*
*  The can be created by using an extended ``xpub`` key to
*  [[HDNodeWallet_fromExtendedKey]] or by
*  [nuetering](HDNodeWallet-neuter) a [[HDNodeWallet]].
*/
var HDNodeVoidWallet = class HDNodeVoidWallet extends VoidSigner {
	/**
	*  The compressed public key.
	*/
	publicKey;
	/**
	*  The fingerprint.
	*
	*  A fingerprint allows quick qay to detect parent and child nodes,
	*  but developers should be prepared to deal with collisions as it
	*  is only 4 bytes.
	*/
	fingerprint;
	/**
	*  The parent node fingerprint.
	*/
	parentFingerprint;
	/**
	*  The chaincode, which is effectively a public key used
	*  to derive children.
	*/
	chainCode;
	/**
	*  The derivation path of this wallet.
	*
	*  Since extended keys do not provider full path details, this
	*  may be ``null``, if instantiated from a source that does not
	*  enocde it.
	*/
	path;
	/**
	*  The child index of this wallet. Values over ``2 *\* 31`` indicate
	*  the node is hardened.
	*/
	index;
	/**
	*  The depth of this wallet, which is the number of components
	*  in its path.
	*/
	depth;
	/**
	*  @private
	*/
	constructor(guard, address, publicKey, parentFingerprint, chainCode, path, index, depth, provider) {
		super(address, provider);
		assertPrivate(guard, _guard, "HDNodeVoidWallet");
		defineProperties(this, { publicKey });
		const fingerprint = dataSlice(ripemd160(sha256(publicKey)), 0, 4);
		defineProperties(this, {
			publicKey,
			fingerprint,
			parentFingerprint,
			chainCode,
			path,
			index,
			depth
		});
	}
	connect(provider) {
		return new HDNodeVoidWallet(_guard, this.address, this.publicKey, this.parentFingerprint, this.chainCode, this.path, this.index, this.depth, provider);
	}
	/**
	*  The extended key.
	*
	*  This key will begin with the prefix ``xpub`` and can be used to
	*  reconstruct this neutered key to derive its children addresses.
	*/
	get extendedKey() {
		assert(this.depth < 256, "Depth too deep", "UNSUPPORTED_OPERATION", { operation: "extendedKey" });
		return encodeBase58Check(concat([
			"0x0488B21E",
			zpad(this.depth, 1),
			this.parentFingerprint,
			zpad(this.index, 4),
			this.chainCode,
			this.publicKey
		]));
	}
	/**
	*  Returns true if this wallet has a path, providing a Type Guard
	*  that the path is non-null.
	*/
	hasPath() {
		return this.path != null;
	}
	/**
	*  Return the child for %%index%%.
	*/
	deriveChild(_index) {
		const index = getNumber(_index, "index");
		assertArgument(index <= 0xffffffff, "invalid index", "index", index);
		let path = this.path;
		if (path) {
			path += "/" + (index & 0x7fffffff);
			if (index & HardenedBit) path += "'";
		}
		const { IR, IL } = ser_I(index, this.chainCode, this.publicKey, null);
		const Ki = SigningKey.addPoints(IL, this.publicKey, true);
		const address = computeAddress(Ki);
		return new HDNodeVoidWallet(_guard, address, Ki, this.fingerprint, hexlify(IR), path, index, this.depth + 1, this.provider);
	}
	/**
	*  Return the signer for %%path%% from this node.
	*/
	derivePath(path) {
		return derivePath(this, path);
	}
};
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/json-crowdsale.js
/**
*  @_subsection: api/wallet:JSON Wallets  [json-wallets]
*/
/**
*  Returns true if %%json%% is a valid JSON Crowdsale wallet.
*/
function isCrowdsaleJson(json) {
	try {
		if (JSON.parse(json).encseed) return true;
	} catch (error) {}
	return false;
}
/**
*  Before Ethereum launched, it was necessary to create a wallet
*  format for backers to use, which would be used to receive ether
*  as a reward for contributing to the project.
*
*  The [[link-crowdsale]] format is now obsolete, but it is still
*  useful to support and the additional code is fairly trivial as
*  all the primitives required are used through core portions of
*  the library.
*/
function decryptCrowdsaleJson(json, _password) {
	const data = JSON.parse(json);
	const password = getPassword(_password);
	const address = getAddress(spelunk(data, "ethaddr:string!"));
	const encseed = looseArrayify(spelunk(data, "encseed:string!"));
	assertArgument(encseed && encseed.length % 16 === 0, "invalid encseed", "json", json);
	const key = getBytes(pbkdf2(password, password, 2e3, 32, "sha256")).slice(0, 16);
	const iv = encseed.slice(0, 16);
	const encryptedSeed = encseed.slice(16);
	const seed = pkcs7Strip(getBytes(new CBC(key, iv).decrypt(encryptedSeed)));
	let seedHex = "";
	for (let i = 0; i < seed.length; i++) seedHex += String.fromCharCode(seed[i]);
	return {
		address,
		privateKey: id(seedHex)
	};
}
// node_modules/.pnpm/ethers@6.17.0/node_modules/ethers/lib.esm/wallet/wallet.js
function stall(duration) {
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve();
		}, duration);
	});
}
/**
*  A **Wallet** manages a single private key which is used to sign
*  transactions, messages and other common payloads.
*
*  This class is generally the main entry point for developers
*  that wish to use a private key directly, as it can create
*  instances from a large variety of common sources, including
*  raw private key, [[link-bip-39]] mnemonics and encrypte JSON
*  wallets.
*/
var Wallet = class Wallet extends BaseWallet {
	/**
	*  Create a new wallet for the private %%key%%, optionally connected
	*  to %%provider%%.
	*/
	constructor(key, provider) {
		if (typeof key === "string" && !key.startsWith("0x")) key = "0x" + key;
		let signingKey = typeof key === "string" ? new SigningKey(key) : key;
		super(signingKey, provider);
	}
	connect(provider) {
		return new Wallet(this.signingKey, provider);
	}
	/**
	*  Resolves to a [JSON Keystore Wallet](json-wallets) encrypted with
	*  %%password%%.
	*
	*  If %%progressCallback%% is specified, it will receive periodic
	*  updates as the encryption process progreses.
	*/
	async encrypt(password, progressCallback) {
		return await encryptKeystoreJson({
			address: this.address,
			privateKey: this.privateKey
		}, password, { progressCallback });
	}
	/**
	*  Returns a [JSON Keystore Wallet](json-wallets) encryped with
	*  %%password%%.
	*
	*  It is preferred to use the [async version](encrypt) instead,
	*  which allows a [[ProgressCallback]] to keep the user informed.
	*
	*  This method will block the event loop (freezing all UI) until
	*  it is complete, which may be a non-trivial duration.
	*/
	encryptSync(password) {
		return encryptKeystoreJsonSync({
			address: this.address,
			privateKey: this.privateKey
		}, password);
	}
	static #fromAccount(account) {
		assertArgument(account, "invalid JSON wallet", "json", "[ REDACTED ]");
		if ("mnemonic" in account && account.mnemonic && account.mnemonic.locale === "en") {
			const mnemonic = Mnemonic.fromEntropy(account.mnemonic.entropy);
			const wallet = HDNodeWallet.fromMnemonic(mnemonic, account.mnemonic.path);
			if (wallet.address === account.address && wallet.privateKey === account.privateKey) return wallet;
			console.log("WARNING: JSON mismatch address/privateKey != mnemonic; fallback onto private key");
		}
		const wallet = new Wallet(account.privateKey);
		assertArgument(wallet.address === account.address, "address/privateKey mismatch", "json", "[ REDACTED ]");
		return wallet;
	}
	/**
	*  Creates (asynchronously) a **Wallet** by decrypting the %%json%%
	*  with %%password%%.
	*
	*  If %%progress%% is provided, it is called periodically during
	*  decryption so that any UI can be updated.
	*/
	static async fromEncryptedJson(json, password, progress) {
		let account = null;
		if (isKeystoreJson(json)) account = await decryptKeystoreJson(json, password, progress);
		else if (isCrowdsaleJson(json)) {
			if (progress) {
				progress(0);
				await stall(0);
			}
			account = decryptCrowdsaleJson(json, password);
			if (progress) {
				progress(1);
				await stall(0);
			}
		}
		return Wallet.#fromAccount(account);
	}
	/**
	*  Creates a **Wallet** by decrypting the %%json%% with %%password%%.
	*
	*  The [[fromEncryptedJson]] method is preferred, as this method
	*  will lock up and freeze the UI during decryption, which may take
	*  some time.
	*/
	static fromEncryptedJsonSync(json, password) {
		let account = null;
		if (isKeystoreJson(json)) account = decryptKeystoreJsonSync(json, password);
		else if (isCrowdsaleJson(json)) account = decryptCrowdsaleJson(json, password);
		else assertArgument(false, "invalid JSON wallet", "json", "[ REDACTED ]");
		return Wallet.#fromAccount(account);
	}
	/**
	*  Creates a new random [[HDNodeWallet]] using the available
	*  [cryptographic random source](randomBytes).
	*
	*  If there is no crytographic random source, this will throw.
	*/
	static createRandom(provider) {
		const wallet = HDNodeWallet.createRandom();
		if (provider) return wallet.connect(provider);
		return wallet;
	}
	/**
	*  Creates a [[HDNodeWallet]] for %%phrase%%.
	*/
	static fromPhrase(phrase, provider) {
		const wallet = HDNodeWallet.fromPhrase(phrase);
		if (provider) return wallet.connect(provider);
		return wallet;
	}
};
// src/modules/ethereum.js
/**
* @param {object} caps granted capabilities: { subkey: SubkeyHandle, provider?: ethers.Provider }
*/
function ethereumModule(caps) {
	const wallet = new Wallet(hexlify(caps.subkey.privateKey), caps.provider ?? null);
	return {
		chain: "ethereum",
		get address() {
			return wallet.address;
		},
		/** personal_sign (EIP-191) a UTF-8 message. */
		signMessage(message) {
			return wallet.signMessage(message);
		},
		/** Raw 32-byte digest signature (eth_sign), no EIP-191 prefix. */
		signDigest(digest) {
			return wallet.signingKey.sign(digest).serialized;
		},
		/** EIP-712 typed data. */
		signTypedData(domain, types, message) {
			return wallet.signTypedData(domain, types, message);
		},
		/** Sign (not send) a transaction — offline-capable (the hostkey model). */
		signTransaction(tx) {
			return wallet.signTransaction(tx);
		},
		/** Send via the granted provider capability. */
		async sendTransaction(tx) {
			if (!caps.provider) throw new Error("no provider capability granted");
			const resp = await wallet.sendTransaction(tx);
			await resp.wait();
			return resp.hash;
		}
	};
}
// src/modules/transactions.js
function transactionsModule(caps) {
	const { chain, txtx } = caps;
	return {
		interface: "transactions",
		/** Build + rewrite a tx (txtx is optional). */
		build(tx, ctx) {
			return txtx ? txtx.rewrite(tx, ctx) : tx;
		},
		/** Sign offline (returns the signed blob / the rewritten form). */
		async sign(tx, ctx) {
			const built = this.build(tx, ctx);
			if (built.kind) return built;
			return chain.signTransaction(built);
		},
		/** Send via the chain module's provider capability. */
		send(tx, ctx) {
			return chain.sendTransaction(this.build(tx, ctx));
		}
	};
}
// src/modules/eip1193.js
const executionPermissionMethods = /* @__PURE__ */ new Set([
	"wallet_getSupportedExecutionPermissions",
	"wallet_requestExecutionPermissions",
	"wallet_getGrantedExecutionPermissions",
	"wallet_revokeExecutionPermission"
]);
const isExecutionPermissionMethod = (method) => executionPermissionMethods.has(method);
const gatedMethods = /* @__PURE__ */ new Set([
	"eth_sendTransaction",
	"eth_signTransaction",
	"eth_sign",
	"personal_sign",
	"eth_signTypedData",
	"eth_signTypedData_v3",
	"eth_signTypedData_v4",
	"wallet_sendCalls",
	"wallet_requestExecutionPermissions",
	"wallet_revokeExecutionPermission"
]);
const isGatedMethod = (method) => gatedMethods.has(method);
function eip1193Module({ chain, chainId, txtx, executionPermissions }) {
	const hexChainId = `0x${chainId.toString(16)}`;
	return {
		async request({ method, params }) {
			if (isExecutionPermissionMethod(method) && executionPermissions) return executionPermissions({
				method,
				params
			});
			switch (method) {
				case "wallet_getSupportedExecutionPermissions": return {};
				case "wallet_getGrantedExecutionPermissions": return [];
				case "eth_accounts":
				case "eth_requestAccounts": return [chain.address];
				case "eth_chainId": return hexChainId;
				case "net_version": return String(chainId);
				case "personal_sign": {
					const [data, address] = params ?? [];
					assertAddress(chain, address);
					return chain.signMessage(data);
				}
				case "eth_signTypedData": {
					const [address, typed] = params ?? [];
					assertAddress(chain, address);
					const t = typeof typed === "string" ? JSON.parse(typed) : typed;
					return chain.signTypedData(t.domain, t.types, t.message);
				}
				case "eth_signTypedData_v3":
				case "eth_signTypedData_v4": {
					const [address, typedJson] = params ?? [];
					assertAddress(chain, address);
					const t = JSON.parse(typedJson);
					return chain.signTypedData(t.domain, t.types, t.message);
				}
				case "eth_sign": {
					const [address, digest] = params ?? [];
					assertAddress(chain, address);
					if (typeof digest !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(digest)) throw Object.assign(/* @__PURE__ */ new Error("eth_sign requires a 32-byte digest"), { code: -32602 });
					return chain.signDigest(digest);
				}
				case "eth_signTransaction": {
					const [tx] = params ?? [];
					const built = txtx ? txtx.rewrite(tx) : tx;
					return chain.signTransaction(built);
				}
				case "eth_sendTransaction": {
					const [tx] = params ?? [];
					const built = txtx ? txtx.rewrite(tx) : tx;
					return chain.sendTransaction(built);
				}
				default: throw Object.assign(/* @__PURE__ */ new Error(`unsupported method: ${method}`), { code: 4200 });
			}
		},
		on() {},
		removeListener() {}
	};
}
function assertAddress(chain, address) {
	if (address && address.toLowerCase() !== chain.address.toLowerCase()) throw Object.assign(/* @__PURE__ */ new Error("unknown account"), { code: 4001 });
}
// src/runtime/user-activation.js
/** EIP-1193 unauthorized. Distinct from 4001 (user rejected). */
const ACTIVATION_REQUIRED = 4100;
/** Thrown by a host/prompt when the user declines an operation. */
var UserRejected = class extends Error {
	constructor(message = "user rejected") {
		super(message);
		this.name = "UserRejected";
		this.code = 4001;
		this.userRejected = true;
	}
};
/**
* Whether an error is a user rejection. Deliberately an explicit marker, not a
* numeric code: the Ethereum module also throws 4001 for "unknown account",
* which is not a refusal and must not break a chain.
*/
function isUserRejection(error) {
	return error instanceof UserRejected || error?.userRejected === true;
}
function activationError(message) {
	return Object.assign(new Error(message), { code: ACTIVATION_REQUIRED });
}
/** Canonical JSON for "is this the same operation", key-sorted. */
function requestKey(method, params) {
	return `${method}:${canonical(params ?? null)}`;
}
function canonical(value) {
	if (typeof value === "bigint") return `"${value.toString()}n"`;
	if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
	if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
	return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
}
/**
* The gate's chain state, one per (origin, turn). A turn is the microtask
* epoch: the page edge stamps it (it can see the page's microtasks); a caller
* that does not stamp one falls back to a host-realm microtask counter.
*/
function createUserActivationGate() {
	const chains = /* @__PURE__ */ new Map();
	function stateFor(originKey, turn) {
		let state = chains.get(originKey);
		if (!state || state.turn !== turn) {
			state = {
				turn,
				activationSatisfied: false,
				lastOutcome: null,
				lastKey: null,
				blocked: false
			};
			chains.set(originKey, state);
		}
		return state;
	}
	/**
	* Run one gated request under the chain rules.
	* @param {object} args
	* @param {string} args.originKey transport-derived origin (never a request field)
	* @param {number|string|undefined} args.turn page-supplied microtask epoch
	* @param {boolean|undefined} args.activation page-edge witness
	* @param {string} args.method EIP-1193 method
	* @param {unknown} args.params
	* @param {() => Promise<unknown>} args.execute the real dispatch
	*/
	async function run({ originKey = "", turn, activation, method, params, execute }) {
		const state = stateFor(originKey, turn ?? hostTurn());
		const key = requestKey(method, params);
		if (state.blocked) throw activationError("previous signature was rejected");
		if (!state.activationSatisfied) {
			if (activation !== true) throw activationError("user activation required");
			state.activationSatisfied = true;
		} else if (!(state.lastOutcome === "success" || state.lastOutcome === "error" && key === state.lastKey)) throw activationError("no successful previous signature in this microtask");
		try {
			const result = await execute();
			state.lastOutcome = "success";
			state.lastKey = key;
			return result;
		} catch (error) {
			const rejected = isUserRejection(error);
			state.lastOutcome = rejected ? "rejected" : "error";
			state.blocked = rejected;
			state.lastKey = key;
			throw error;
		}
	}
	return { run };
}
let hostEpoch = 0;
let hostEpochScheduled = false;
function hostTurn() {
	const turn = hostEpoch;
	if (!hostEpochScheduled) {
		hostEpochScheduled = true;
		const bump = () => {
			hostEpoch += 1;
			hostEpochScheduled = false;
		};
		if (typeof queueMicrotask === "function") queueMicrotask(bump);
		else Promise.resolve().then(bump);
	}
	return turn;
}
// src/txtx/delegation.js
const abi = new Interface(["function redeemDelegations(bytes[],bytes32[],bytes[])"]);
const coder = AbiCoder.defaultAbiCoder();
const mode = (prefix) => `0x${prefix}${"00".repeat(31)}`;
/** Construct the call the authorized session account must make. The manager enforces the grant. */
function delegatedCall(grant, calls) {
	if (!Array.isArray(grant.dependencies) || grant.dependencies.length !== 0) throw new Error("deploy and verify dependencies first");
	if (!isHexString(grant.context, true) || grant.context === "0x" || !Array.isArray(calls) || !calls.length) throw new Error("invalid redemption");
	const chainId = BigInt(grant.chainId);
	const session = getAddress(grant.to), grantor = getAddress(grant.from), manager = getAddress(grant.delegationManager);
	if (chainId <= 0n || session === grantor || [
		session,
		grantor,
		manager
	].some((a) => BigInt(a) === 0n)) throw new Error("invalid delegation identity");
	const tuples = calls.map(({ to, value = 0n, data = "0x", from, chainId: callChain, kind }) => {
		if (kind !== void 0 || from !== void 0 && getAddress(from) !== grantor || callChain !== void 0 && BigInt(callChain) !== chainId) throw new Error("invalid delegated action identity");
		return [
			getAddress(to),
			BigInt(value),
			data
		];
	});
	const execution = tuples.length === 1 ? solidityPacked([
		"address",
		"uint256",
		"bytes"
	], tuples[0]) : coder.encode(["tuple(address,uint256,bytes)[]"], [tuples]);
	const data = abi.encodeFunctionData("redeemDelegations", [
		[grant.context],
		[mode(tuples.length === 1 ? "00" : "01")],
		[execution]
	]);
	return Object.freeze({
		kind: "erc7710",
		chainId,
		session,
		grantor,
		to: manager,
		data,
		value: 0n
	});
}
/** Only known CALL wrappers are available on this path, not the generic rewrite pipeline. */
function rewriteDelegated(grant, calls, route) {
	const call = delegatedCall(grant, calls);
	switch (route.kind) {
		case "direct": return Object.freeze({
			...call,
			from: call.session
		});
		case "userop": {
			const entryPoint = getAddress(route.entryPoint);
			if (BigInt(entryPoint) === 0n) throw new Error("invalid EntryPoint");
			const sessionAbi = new Interface(["function execute(address,uint256,bytes)"]);
			return Object.freeze({
				...call,
				kind: "userop",
				entryPoint,
				sender: call.session,
				callData: sessionAbi.encodeFunctionData("execute", [
					call.to,
					call.value,
					call.data
				])
			});
		}
		case "safe": return Object.freeze({
			...call,
			kind: "safe",
			safe: call.session,
			operation: 0
		});
		default: throw new Error("unsupported delegated route");
	}
}
/** The host supplies a verified, session-only transport; never retry through the grantor. */
async function submitDelegated(grant, calls, route, transport) {
	const built = rewriteDelegated(grant, calls, route);
	if (await transport.supports(built) !== true) throw new Error("unverified delegated transport");
	await transport.simulate(built);
	return transport.submit(built);
}
// src/txtx/index.js
var TxTx = class {
	constructor() {
		this.rewriters = [];
	}
	/** Register a rewrite module: (tx, ctx) → tx' (a new tx shape) or null to pass. */
	use(fn) {
		this.rewriters.push(fn);
		return this;
	}
	/** Run the pipeline: each rewriter transforms the tx. */
	rewrite(tx, ctx = {}) {
		return this.rewriters.reduce((t, fn) => fn(t, ctx) ?? t, tx);
	}
	/** Delegation never enters the ordinary owner-signing pipeline. */
	rewriteDelegated(grant, calls, route) {
		return rewriteDelegated(grant, calls, route);
	}
};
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
/** Serialize a vnode tree to JSON (function props are dropped — events are
*  rebound on the receiving side). */
function serialize(node) {
	if (typeof node === "string" || typeof node === "number") return String(node);
	return JSON.stringify({
		tag: node.tag,
		props: Object.fromEntries(Object.entries(node.props ?? {}).filter(([k]) => !k.startsWith("on"))),
		children: (node.children ?? []).map(serialize)
	});
}
// src/runtime/wallet-host.js
function createWalletHost({ storage = null, executionPermissionsForOrigin, delegationForOrigin, requireActivation = true } = {}) {
	const loader = new Loader();
	const activationGate = createUserActivationGate();
	let wallet = null;
	function unlock(store, password) {
		if (!store) throw new Error("no encrypted wallet store supplied");
		const keybox = new Keybox(openStore(store instanceof Uint8Array ? store : Uint8Array.from(store), password).mnemonic);
		const chain = loader.load("ethereum", ethereumModule, { subkey: keybox.derive("m/44'/60'/0'/0/0") });
		const txs = loader.load("transactions", transactionsModule, {
			chain,
			txtx: new TxTx()
		});
		const provider = eip1193Module({
			chain,
			chainId: 1
		});
		loader.exposeApi("eip1193", "ethereum", true);
		wallet = {
			chain,
			txs,
			provider
		};
		return { address: chain.address };
	}
	function ui() {
		return serialize(vnode("div", { class: "floret" }, vnode("h1", {}, "floret"), vnode("p", { class: "address" }, wallet ? wallet.chain.address : "locked")));
	}
	async function unlockRequest(request) {
		const result = unlock(request.store ?? await storage?.load?.(), request.password);
		if (request.store) await storage?.save?.(Array.from(request.store));
		return result;
	}
	return async function handle(request, { origin } = {}) {
		if (!request || typeof request.type !== "string") throw new Error("invalid request");
		const handlers = {
			unlock: () => unlockRequest(request),
			unlockSaved: async () => {
				if (!storage?.load) throw new Error("persistent wallet storage is unavailable");
				const saved = await storage.load();
				if (!saved) throw new Error("no saved wallet store");
				return unlock(saved, request.password);
			},
			seal: async () => {
				if (typeof request.mnemonic !== "string" || typeof request.password !== "string" || !request.password) throw new Error("mnemonic and non-empty password are required");
				const store = Array.from(sealStore({
					mnemonic: request.mnemonic,
					modules: ["ethereum"]
				}, request.password));
				await storage?.save?.(store);
				return { store };
			},
			ui: () => ({ ui: ui() }),
			redeemDelegation: async () => {
				if (!wallet) throw new Error("locked");
				const grantRoute = origin ? await delegationForOrigin?.(origin) : null;
				if (grantRoute?.verifiedOnChain !== true) throw Object.assign(/* @__PURE__ */ new Error("redeem requires a verified on-chain grant"), { code: 4100 });
				return { result: await submitDelegated(request.grant, request.calls, request.route, grantRoute.transport) };
			},
			provider: async () => {
				if (!wallet) throw new Error("locked");
				const rpc = request.request;
				const witness = request.activation;
				const turn = request.turn;
				const dispatch = async () => {
					if (isExecutionPermissionMethod(rpc?.method) && executionPermissionsForOrigin && origin) {
						const handler = await executionPermissionsForOrigin(origin);
						if (handler) return await handler(rpc);
					}
					return await wallet.provider.request(rpc);
				};
				if (requireActivation && isGatedMethod(rpc?.method)) return { result: await activationGate.run({
					originKey: origin ?? "",
					turn,
					activation: witness,
					method: rpc.method,
					params: rpc.params,
					execute: dispatch
				}) };
				return { result: await dispatch() };
			},
			status: () => ({
				unlocked: !!wallet,
				address: wallet?.chain.address ?? null
			})
		};
		if (!Object.hasOwn(handlers, request.type)) throw new Error("unknown message");
		return (0, handlers[request.type])();
	};
}
/** Expose an async request handler on a MessagePort. */
function servePort(port, handler) {
	if (!port || typeof port.postMessage !== "function") throw new TypeError("a MessagePort is required");
	const onMessage = async (event) => {
		const msg = event.data ?? event;
		if (msg?.floret !== "link" || msg.version !== 1 || !msg.id) return;
		try {
			const result = await handler(msg.request);
			port.postMessage({
				floret: "link-response",
				version: 1,
				id: msg.id,
				ok: true,
				result
			});
		} catch (error) {
			port.postMessage({
				floret: "link-response",
				version: 1,
				id: msg.id,
				ok: false,
				error: String(error?.message ?? error),
				code: error?.code
			});
		}
	};
	const removeListener = addPortListener(port, onMessage);
	port.start?.();
	return removeListener;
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
// link-site/src/storage.js
const DB_NAME = "floret-link";
const STORE = "wallet";
function openDb() {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}
async function loadSealedStore() {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const request = db.transaction(STORE).objectStore(STORE).get("store");
		request.onsuccess = () => resolve(request.result ?? null);
		request.onerror = () => reject(request.error);
		request.transaction.oncomplete = () => db.close();
	});
}
async function saveSealedStore(value) {
	if (!Array.isArray(value) || !value.length || value.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 255)) throw new TypeError("only an encrypted hostkey byte array may be persisted");
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).put(value, "store");
		tx.oncomplete = () => {
			db.close();
			resolve();
		};
		tx.onerror = () => {
			db.close();
			reject(tx.error);
		};
		tx.onabort = () => {
			db.close();
			reject(tx.error ?? /* @__PURE__ */ new Error("store write aborted"));
		};
	});
}
// link-site/sw.js
const host = createWalletHost({ storage: {
	load: loadSealedStore,
	save: saveSealedStore
} });
self.addEventListener("message", (event) => {
	const data = event.data;
	const port = event.ports?.[0];
	if (data?.floret !== "link-connect" || data.version !== 1 || !port) return;
	const origin = event.source?.url ? new URL(event.source.url).origin : null;
	if (origin !== self.location.origin) {
		port.postMessage({
			floret: "link-error",
			error: "cross-origin host connections are not allowed"
		});
		port.close();
		return;
	}
	servePort(port, (request) => host(request, { origin }));
	port.postMessage({
		floret: "link-ready",
		version: 1
	});
});

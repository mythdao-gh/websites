// @mythdao/websites-wots — thin re-export of the shared WOTS+C standard.
//
// The one normative implementation now lives in eth-utils/wots/js
// (`@mythdao/wots-c`, spec `eth-utils/wots/spec/SPEC-wots-c.md`). This package
// keeps the sites' build tooling on the same code, so a build signature
// verifies against the standard's vectors (and the Solidity `WotsC` verifier).
export {
  schemeSeed,
  publicParam,
  address,
  th,
  isCodeword,
  codeword,
  messageDigest,
  chain,
  wotsSecrets,
  wotsLeafHash,
  wotsLeaf,
  wotsSign,
  wotsVerify,
  keyPair,
  hex,
  unhex,
} from "../../../../eth/utils/wots/js/index.js";

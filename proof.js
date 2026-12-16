"use strict";

const ReportProof = (() => {
  const marker = "@@NUMBERHEROES_PROOF@@";
  const prefix = "NH1.sha256.";
  const uncheckedMarker = "NH1.unchecked";
  const webCrypto = globalThis.crypto ??
    (typeof module !== "undefined" && module.exports ? require("node:crypto").webcrypto : null);

  // An unkeyed digest detects edits after export but is not proof of honest play.
  async function checksum(text) {
    // Browsers and text editors can change the line endings when copying a report.
    const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trimEnd();
    const digest = await webCrypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function seal(draft) {
    if (draft.split(marker).length !== 2) throw new Error("Missing or repeated proof marker.");
    const digest = await checksum(draft.replace(marker, prefix));
    return draft.replace(marker, prefix + digest);
  }

  async function verify(text) {
    // A checksum decides first: an unchecked marker must not hide a tampered report.
    const matches = [...text.matchAll(/\bNH1\.sha256\.([a-f0-9]{64})\b/g)];
    if (matches.length > 1) return "missing";
    if (matches.length === 0) return text.includes(uncheckedMarker) ? "unchecked" : "missing";
    const [proof, digest] = matches[0];
    const start = matches[0].index;
    const unsigned = text.slice(0, start) + prefix + text.slice(start + proof.length);
    return await checksum(unsigned) === digest ? "valid" : "invalid";
  }

  return { marker, uncheckedMarker, seal, verify };
})();

if (typeof module !== "undefined" && module.exports) module.exports = ReportProof;

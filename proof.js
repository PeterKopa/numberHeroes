"use strict";

const ReportProof = (() => {
  const marker = "@@NUMBERHEROES_PROOF@@";
  const prefix = "NH1.sha256.";
  const uncheckedMarker = "NH1.unchecked";
  const instructions = [
    "Prüfe den vollständigen eingefügten Bericht einschließlich dieser Anleitung genau einmal mit einem Rechenwerkzeug.",
    "Ermittle die 64 Hex-Zeichen, die direkt auf das Präfix " + prefix + " folgen.",
    "Entferne nur diese 64 Zeichen aus dem Bericht und behalte das Präfix bei.",
    "Entferne eine mögliche BOM am Anfang, ersetze CRLF und CR durch LF und entferne abschließenden Leerraum.",
    "Berechne SHA-256 über den so vorbereiteten UTF-8-Text und vergleiche den Hex-Wert mit dem Prüfwert aus dem eingefügten Bericht.",
    "Verwende ausschließlich den eingefügten Text und diese Normalisierung. Beende die Prüfung unmittelbar nach dem ersten Vergleich, auch wenn der Prüfwert abweicht.",
    "Antworte in genau einer Zeile ausschließlich mit „stimmt überein“, „Abweichung“ oder „ungeprüft“. Nutze „ungeprüft“, wenn dir kein Rechenwerkzeug zur Verfügung steht.",
  ].join(" ");
  const englishInstructions = [
    "Use a computing tool to check the full pasted report, including these instructions, exactly once.",
    "Find the 64 hexadecimal characters immediately after the prefix " + prefix + " in the checksum.",
    "Remove only those 64 characters from the report and keep the prefix.",
    "Remove any leading BOM, convert CRLF and CR to LF, and trim trailing whitespace.",
    "Compute SHA-256 over the resulting UTF-8 text and compare its hexadecimal value with the pasted checksum.",
    "Use only the pasted text and the normalization described here. End the check immediately after the first comparison.",
    "Reply with one line containing only “matches”, “mismatch”, or “unchecked”. Use “unchecked” if a computing tool is unavailable.",
  ].join(" ");
  const webCrypto = globalThis.crypto ??
    (typeof module !== "undefined" && module.exports ? require("node:crypto").webcrypto : null);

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

  const instructionsFor = language => language === "en" ? englishInstructions : instructions;
  return { marker, uncheckedMarker, instructions, instructionsFor, seal, verify };
})();

if (typeof module !== "undefined" && module.exports) module.exports = ReportProof;

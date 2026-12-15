const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { marker, uncheckedMarker, instructions, seal, verify } = require("../proof.js");
const { Round, makeQuestions, makeReport, csv } = require("../logic.js");

test("the checksum detects edits anywhere in a report", async () => {
  const report = await seal(`# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${marker}\n`);
  assert.match(report, /NH1\.sha256\.[a-f0-9]{64}/);
  assert.equal(await verify(report), "valid");
  assert.equal(await verify(report.replace("5 von 5", "4 von 5")), "invalid");
  assert.equal(await verify(report + "Weitere Ergebnisse"), "invalid");
  assert.equal(await verify(report.replace(/NH1\.sha256\.[a-f0-9]{64}/, "")), "missing");
  assert.equal(await verify(report + report), "missing");
});

test("unchecked marker is recognized as unverifiable", async () => {
  const report = `# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${uncheckedMarker}\n`;
  assert.equal(await verify(report), "unchecked");
  assert.equal(await verify(`\uFEFF${report}`), "unchecked");
  assert.notEqual(await verify(report.replace(uncheckedMarker, "NH1.sha256." + "0".repeat(64))), "unchecked");
});

test("CSV has a checksum column and tolerates copy and download line endings", async () => {
  const config = { mode: "race", rows: [3], questionCount: 4, limitSeconds: 30, transfer: false };
  const round = new Round({ questions: makeQuestions(3, 4), row: 3, limitSeconds: 30 });
  round.abort(0);
  const report = makeReport("2026-03-05T12:15:00Z", config, [round], 0);
  const stamped = await seal(csv(report, { checksum: marker, instructions }));
  assert.match(stamped.split("\r\n")[0], /,KI-Prüfanleitung,Prüfsumme$/);
  assert.equal(await verify("\uFEFF" + stamped), "valid");
  assert.equal(await verify(stamped.replaceAll("\r\n", "\n")), "valid");
  const changed = stamped.replace(",Abgebrochen,", ",Beendet,");
  assert.notEqual(changed, stamped);
  assert.equal(await verify(changed), "invalid");
});

test("the terminal check prints one verdict and exits with the corresponding status", async () => {
  const command = path.join(__dirname, "..", "verify-report.cjs");
  const report = await seal(`# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${marker}\n`);
  const noLocale = { LC_ALL: "", LC_MESSAGES: "", LANG: "" };
  const inputs = [report, report.replace("5 von 5", "4 von 5"), "Bericht ohne Prüfsumme", `Bericht ${uncheckedMarker}`];
  const codes = [0, 1, 2, 2];
  const english = ["matches\n", "mismatch\n", "unchecked\n", "unchecked\n"];
  const german = ["stimmt überein\n", "Abweichung\n", "ungeprüft\n", "ungeprüft\n"];
  const cases = [
    { env: noLocale, output: english },
    { env: { ...noLocale, LC_ALL: "de_DE.UTF-8" }, output: german },
    { env: { ...noLocale, LANG: "en_US.UTF-8" }, output: english },
    { env: noLocale, args: ["--lang=de"], output: german },
    { env: { ...noLocale, LC_ALL: "de_DE.UTF-8" }, args: ["--lang=en"], output: english },
  ];
  for (const { env, args = [], output } of cases) {
    for (const [index, input] of inputs.entries()) {
      const result = spawnSync(process.execPath, [command, ...args], { input, encoding: "utf8", env: { ...process.env, ...env } });
      assert.equal(result.stdout, output[index]);
      assert.equal(result.status, codes[index]);
      assert.equal(result.stderr, "");
    }
  }
});

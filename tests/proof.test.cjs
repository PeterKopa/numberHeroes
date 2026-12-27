const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { marker, uncheckedMarker, seal, verify } = require("../proof.js");
const { Round, makeQuestions, makeReport, csv } = require("../logic.js");

test("the checksum detects edits to a report when its checksum is unchanged", async () => {
  const report = await seal(`# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${marker}\n`);
  assert.match(report, /NH1\.sha256\.[a-f0-9]{64}/);
  assert.equal(await verify(report), "valid");
  assert.equal(await verify(report.replace("5 von 5", "4 von 5")), "invalid");
  assert.equal(await verify(report + "Weitere Ergebnisse"), "invalid");
  assert.equal(await verify(report.replace(/NH1\.sha256\.[a-f0-9]{64}/, "")), "missing");
  assert.equal(await verify(report + report), "missing");
});

test("a matching checksum does not authenticate the original export", async () => {
  const draft = `# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${marker}\n`;
  const report = await seal(draft);
  const editedReport = await seal(draft.replace("5 von 5", "4 von 5"));
  assert.notEqual(editedReport, report);
  assert.equal(await verify(editedReport), "valid");
});

test("unchecked marker is recognized as unverifiable", async () => {
  const report = `# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${uncheckedMarker}\n`;
  assert.equal(await verify(report), "unchecked");
  assert.equal(await verify(`\uFEFF${report}`), "unchecked");
  assert.notEqual(await verify(report.replace(uncheckedMarker, "NH1.sha256." + "0".repeat(64))), "unchecked");
});

test("a checksum decides before an unchecked marker can hide a tampered report", async () => {
  const report = await seal(`# Lernbericht\n\n5 von 5 richtig\n\nPrüfsumme: ${marker}\n`);
  assert.equal(await verify(report.replace("5 von 5", "4 von 5") + ` ${uncheckedMarker}`), "invalid");
  assert.equal(await verify(report + ` ${uncheckedMarker}`), "invalid");
  assert.equal(await verify(report + report + uncheckedMarker), "missing");
  assert.equal(await verify(`# Lernbericht\n\nPrüfsumme: ${uncheckedMarker}\n`), "unchecked");
});

test("CSV has a checksum column and tolerates copy and download line endings", async () => {
  const config = { mode: "race", rows: [3], questionCount: 4, limitSeconds: 30, transfer: false };
  const round = new Round({ questions: makeQuestions(3, 4), row: 3, limitSeconds: 30 });
  round.abort(0);
  const report = makeReport("2026-03-05T12:15:00Z", config, [round], 0);
  const stamped = await seal(csv(report, { checksum: marker }));
  assert.match(stamped.split("\r\n")[0], /^Datum,Spielmodus,Gewählte Reihen,Aufgaben pro Gruppe,Eingestelltes Zeitlimit \(s\),Größere Aufgaben aktiviert,Runde,/);
  assert.match(stamped.split("\r\n")[0], /,Rechenarten,Gruppen,Negative Zahlen,Rechenart,Gruppen-ID,Prüfsumme$/);
  assert.doesNotMatch(stamped, /KI-Prüfanleitung/);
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

test("the terminal check reports unreadable reports and wrong usage as errors", () => {
  const command = path.join(__dirname, "..", "verify-report.cjs");
  const env = { ...process.env, LC_ALL: "", LC_MESSAGES: "", LANG: "" };
  const missing = path.join(__dirname, "missing-report.md");
  const cases = [
    { args: [missing], stderr: /^Could not read the report: / },
    { args: ["one.md", "two.md"], stderr: /^Check exactly one report file or pass the report through standard input\.\n$/ },
  ];
  for (const { args, stderr } of cases) {
    const result = spawnSync(process.execPath, [command, ...args], { encoding: "utf8", env });
    assert.equal(result.stdout, "");
    assert.match(result.stderr, stderr);
    assert.equal(result.status, 3);
  }
  const german = spawnSync(process.execPath, [command, missing], { encoding: "utf8", env: { ...env, LC_ALL: "de_DE.UTF-8" } });
  assert.equal(german.stdout, "");
  assert.match(german.stderr, /^Bericht konnte nicht gelesen werden: /);
  assert.equal(german.status, 3);
  // A readable file without a checksum still yields a verdict on stdout.
  const readable = spawnSync(process.execPath, [command, path.join(__dirname, "..", "README.md")], { encoding: "utf8", env });
  assert.equal(readable.stdout, "unchecked\n");
  assert.equal(readable.stderr, "");
  assert.equal(readable.status, 2);
});

test("NH1 accepts old CSV and detects edits to signed arithmetic reports", async () => {
  const legacy = await seal("Datum,Rechnung,Prüfsumme\r\n2026-03-05,6 × 7," + marker + "\r\n");
  assert.equal(await verify(legacy), "valid");
  const config = { operations: ["divide"], negative: true, rows: [6], questionCount: 4 };
  const round = new Round({ questions: makeQuestions(6, 4, () => 0, config), row: 6 });
  round.abort(0);
  const output = await seal(csv(makeReport("2026", config, [round], 0), { checksum: marker }, "en"));
  assert.match(output, /,divide,6,yes,divide,6,NH1/);
  assert.equal(await verify("\uFEFF" + output), "valid");
  assert.equal(await verify(output.replace("÷", "×")), "invalid");
  assert.equal(await verify(output.replace(",yes,divide,", ",no,divide,")), "invalid");
});

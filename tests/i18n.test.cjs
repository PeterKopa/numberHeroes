const test = require("node:test");
const assert = require("node:assert/strict");
const { detectLanguage, messagesFor } = require("../i18n.js");
const { Round, makeQuestions, makeReport, markdown, csv } = require("../logic.js");
const { marker, seal, verify } = require("../proof.js");

test("the browser defaults to its first supported language, with German as the fallback", () => {
  assert.equal(detectLanguage(["en-GB", "de"]), "en");
  assert.equal(detectLanguage(["fr-FR", "de-CH", "en-US"]), "de");
  assert.equal(detectLanguage(["es-ES", "en-US"]), "en");
  assert.equal(detectLanguage(["it-IT"]), "de");
  assert.equal(detectLanguage([]), "de");
  assert.equal(detectLanguage(["de_DE.UTF-8"]), "de");
  assert.equal(detectLanguage(["it-IT"], "en"), "en");
  assert.equal(detectLanguage([], "en"), "en");
});

test("the footer formats release and build labels in both languages", () => {
  const german = messagesFor("de");
  const english = messagesFor("en");
  assert.equal(german.buildVersion("1.2.3"), "Version 1.2.3");
  assert.equal(english.buildVersion("1.2.3"), "Version 1.2.3");
  assert.equal(german.buildCommit("abcdef0", ""), "Build abcdef0");
  assert.equal(english.buildCommit("abcdef0", ""), "Build abcdef0");
  assert.equal(german.buildCommit("abcdef0", "v1.2.3"), "Build abcdef0 · letzter Tag: v1.2.3");
  assert.equal(english.buildCommit("abcdef0", "v1.2.3"), "Build abcdef0 · last tag: v1.2.3");
});

test("English Markdown and CSV localize the report without changing checksum verification", async () => {
  const config = { mode: "race", rows: [3], questionCount: 4, limitSeconds: 30, transfer: false };
  const round = new Round({ questions: makeQuestions(3, 4), row: 3, limitSeconds: 30 });
  round.start(0);
  round.submit("0", 350);
  round.tick(30_000);
  const report = makeReport("2026-03-05T12:15:00Z", config, [round], 30_000);

  const english = markdown(report, "en");
  assert.match(english, /# NumberHeroes – My Race/);
  assert.match(english, /## 3 times table/);
  assert.match(english, /Time expired/);
  assert.match(english, /Unanswered \(shown\)/);
  assert.match(markdown(report), /## 3er-Reihe/);

  const stampedCsv = await seal(csv(report, { checksum: marker }, "en"));
  assert.match(stampedCsv.split("\r\n")[0], /Date,Game mode,Selected tables/);
  assert.match(stampedCsv.split("\r\n")[0], /,Checksum$/);
  assert.doesNotMatch(stampedCsv, /AI verification instructions/);
  assert.equal(await verify(stampedCsv), "valid");
  assert.equal(await verify(stampedCsv.replace("Time expired", "Completed")), "invalid");
  assert.equal(messagesFor("en").report.checksum, "Checksum");
  assert.equal(messagesFor("de").report.instructions, undefined);
});

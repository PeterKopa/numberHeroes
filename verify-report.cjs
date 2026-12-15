"use strict";

const { readFile } = require("node:fs/promises");
const { verify } = require("./proof.js");
const { detectLanguage, languageNames, messagesFor } = require("./i18n.js");

const exitCodes = { valid: 0, invalid: 1, missing: 2, unchecked: 2 };
const errorExitCode = 3;
const option = "--lang=";

// The terminal answers in English by default and in German for a German locale or --lang=de.
function languageFor(args, env) {
  const requested = args.find(arg => arg.startsWith(option))?.slice(option.length).toLowerCase();
  if (Object.hasOwn(languageNames, requested)) return requested;
  const locale = env.LC_ALL || env.LC_MESSAGES || env.LANG;
  return detectLanguage([locale].filter(Boolean), "en");
}

async function readReport(path) {
  if (!path || path === "-") {
    process.stdin.setEncoding("utf8");
    let report = "";
    for await (const chunk of process.stdin) report += chunk;
    return report;
  }
  return readFile(path, "utf8");
}

async function checkReport(args, text) {
  const paths = args.filter(arg => !arg.startsWith(option));
  if (paths.length > 1) throw new Error(text.reportUsage);
  let report;
  try {
    report = await readReport(paths[0]);
  } catch (error) {
    throw new Error(text.reportUnreadable(error.message));
  }
  return verify(report);
}

const args = process.argv.slice(2);
const text = messagesFor(languageFor(args, process.env));
checkReport(args, text)
  .then(status => {
    process.stdout.write(text.verdict[status] + "\n");
    process.exitCode = exitCodes[status];
  })
  .catch(error => {
    // An unreadable report is an error, not a verdict: nothing was checked.
    process.stderr.write(error.message + "\n");
    process.exitCode = errorExitCode;
  });

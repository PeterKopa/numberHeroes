const { readFile } = require("node:fs/promises");
const { verify } = require("./proof.js");
const { detectLanguage, languageNames, messagesFor } = require("./i18n.js");

const exitCodes = { valid: 0, invalid: 1, missing: 2, unchecked: 2 };
const option = "--lang=";

// The terminal answers in English by default and in German for a German locale or --lang=de.
function languageFor(args, env) {
  const requested = args.find(arg => arg.startsWith(option))?.slice(option.length).toLowerCase();
  if (Object.hasOwn(languageNames, requested)) return requested;
  const locale = env.LC_ALL || env.LC_MESSAGES || env.LANG;
  return detectLanguage([locale].filter(Boolean), "en");
}

async function checkReport(args) {
  const paths = args.filter(arg => !arg.startsWith(option));
  if (paths.length > 1) return "missing";
  const [path] = paths;
  if (path && path !== "-") return verify(await readFile(path, "utf8"));

  process.stdin.setEncoding("utf8");
  let report = "";
  for await (const chunk of process.stdin) report += chunk;
  return verify(report);
}

const args = process.argv.slice(2);
checkReport(args)
  .catch(() => "missing")
  .then(status => {
    process.stdout.write(messagesFor(languageFor(args, process.env)).verdict[status] + "\n");
    process.exitCode = exitCodes[status];
  });

"use strict";

const { execFileSync } = require("node:child_process");
const { mkdir, writeFile } = require("node:fs/promises");
const { dirname, resolve, sep } = require("node:path");
const { detectLanguage, messagesFor } = require("./i18n.js");

const buildMarker = '<span id="build-info" hidden></span>';
const siteFiles = ["index.html", "style.css", "i18n.js", "logic.js", "proof.js", "app.js", "LICENSE"];

function git(...args) {
  return execFileSync("git", args, { cwd: __dirname, stdio: ["ignore", "pipe", "pipe"] });
}

function escapeAttribute(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

// Windows recognizes device names even with extensions or superscript digits.
const deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;

function isSafeAsset(file) {
  return file.startsWith("assets/") && file.split("/").every(part =>
    part !== "" && !/[<>:"\\|?*\x00-\x1f]|[. ]$/.test(part) && !deviceName.test(part)
  );
}

async function prepareSite(args, text) {
  if (args.length !== 2) throw new Error(text.siteUsage);
  const [ref, output] = args;
  const commit = git("rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`).toString().trim();
  const shortCommit = git("rev-parse", "--short", commit).toString().trim();
  const description = git("describe", "--tags", "--match", "v[0-9]*", "--long", "--always", commit).toString().trim();
  const [, nearestTag = "", distance] = description.match(/^(.*)-(\d+)-g[0-9a-f]+$/) || [];
  const resolvedRef = git("rev-parse", "--symbolic-full-name", "--verify", "--end-of-options", ref).toString().trim();
  const [, requestedTag] = resolvedRef.match(/^refs\/tags\/(v[0-9].*)$/) || [];
  const tag = requestedTag || nearestTag;
  const isRelease = Boolean(requestedTag) || distance === "0";
  const release = isRelease ? tag.slice(1) : "";

  // Read every file from the resolved commit, even if the checkout has local edits.
  const assets = git("ls-tree", "-r", "--name-only", "-z", commit, "--", "assets/").toString().split("\0").filter(Boolean);
  const directory = resolve(output);
  const assetRoot = resolve(directory, "assets") + sep;
  for (const file of assets) {
    if (!isSafeAsset(file) || !resolve(directory, file).startsWith(assetRoot)) {
      throw new Error(text.siteUnsafeAsset(JSON.stringify(file)));
    }
  }

  const files = new Map([...siteFiles, ...assets].map(file => [file, git("show", `${commit}:${file}`)]));
  const html = files.get("index.html").toString();
  if (!html.includes(buildMarker)) throw new Error(text.siteMissingBuildInfo);
  const buildInfo = `<span id="build-info" hidden data-commit="${shortCommit}" data-tag="${escapeAttribute(tag)}" data-release="${escapeAttribute(release)}"></span>`;
  files.set("index.html", html.replace(buildMarker, () => buildInfo));

  await mkdir(directory);
  for (const [file, contents] of files) {
    const destination = resolve(directory, file);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, contents);
  }
}

module.exports = { isSafeAsset };

if (require.main === module) {
  const locale = process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG;
  const text = messagesFor(detectLanguage([locale].filter(Boolean), "en"));
  prepareSite(process.argv.slice(2), text).catch(error => {
    process.stderr.write((error.stderr?.toString().trim() || error.message) + "\n");
    process.exitCode = 1;
  });
}

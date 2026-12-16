"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } = require("node:fs/promises");
const { join } = require("node:path");

test("prepares site files and footer metadata from the selected commit", async t => {
  const temporary = process.env.RUNNER_TEMP || process.env.TMPDIR || process.env.TEMP || "/tmp";
  const directory = await mkdtemp(join(temporary, "numberheroes-site-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const repo = join(directory, "repo");
  await mkdir(repo);

  const files = ["index.html", "style.css", "i18n.js", "logic.js", "proof.js", "app.js", "LICENSE", "assets"];
  for (const file of [...files, "prepare-site.cjs"]) {
    await cp(join(__dirname, "..", file), join(repo, file), { recursive: true });
  }
  await mkdir(join(repo, "assets", "nested"));
  await writeFile(join(repo, "assets", "nested", "sample.txt"), "Nested asset");

  const options = { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
  const git = (...args) => execFileSync("git", args, options).trim();
  async function prepare(ref, output) {
    const destination = join(directory, output);
    execFileSync(process.execPath, ["prepare-site.cjs", ref, destination], options);
    return readFile(join(destination, "index.html"), "utf8");
  }

  git("init", "--quiet");
  git("config", "user.name", "NumberHeroes Test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("add", "--", ".");
  git("commit", "--quiet", "-m", "Site files");
  const firstCommit = git("rev-parse", "--short", "HEAD");
  const unstamped = await readFile(join(repo, "index.html"), "utf8");
  assert.match(unstamped, /<span id="build-info" hidden><\/span>/);

  const untagged = await prepare("HEAD", "untagged");
  assert.ok(untagged.includes(`data-commit="${firstCommit}" data-tag="" data-release=""`));

  git("tag", "--no-sign", "v1.2.3");
  git("tag", "--no-sign", "-a", "v1.2.4", "-m", "Another tag on the same commit");
  const release = await prepare("refs/tags/v1.2.3", "release");
  assert.ok(release.includes(`data-commit="${firstCommit}" data-tag="v1.2.3" data-release="1.2.3"`));

  git("commit", "--quiet", "--allow-empty", "-m", "Commit after tags");
  const secondCommit = git("rev-parse", "--short", "HEAD");
  const committedStyle = await readFile(join(repo, "style.css"));
  await writeFile(join(repo, "style.css"), "/* local edit */");
  const build = await prepare("HEAD", "build");
  assert.ok(build.includes(`data-commit="${secondCommit}" data-tag="v1.2.4" data-release=""`));
  assert.deepEqual(await readFile(join(directory, "build", "style.css")), committedStyle);
  assert.deepEqual(
    await readFile(join(directory, "build", "assets", "hero-2.png")),
    await readFile(join(repo, "assets", "hero-2.png")),
  );
  assert.equal(await readFile(join(directory, "build", "assets", "nested", "sample.txt"), "utf8"), "Nested asset");

  await t.test("rejects a literal backslash in an asset name before creating the output", {
    skip: process.platform === "win32",
  }, async () => {
    const asset = "assets/cover\\small.png";
    await writeFile(join(repo, asset), "Sample asset");
    git("add", "--", asset);
    git("commit", "--quiet", "-m", "Add asset with a nonportable name");
    const destination = join(directory, "invalid");

    assert.throws(() => execFileSync(process.execPath, ["prepare-site.cjs", "HEAD", destination], {
      ...options,
      env: { ...process.env, LC_ALL: "en" },
    }), { status: 1, stderr: /^Unsafe asset path:/ });
    await assert.rejects(stat(destination), { code: "ENOENT" });
  });
});

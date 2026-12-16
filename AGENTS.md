# AGENTS.md

Guidance for coding agents working on NumberHeroes, a browser game for practising the times tables (2–9) with a German and English UI, built as static files: open `index.html` and it runs. Read this before changing anything.

## Ground rules

- **Offline playable.** Keep every resource the game loads inside the repository as a local file and load `i18n.js`, `logic.js`, `proof.js` and `app.js` in `index.html` as deferred classic scripts in this order, so the game runs from `file://` and from a web server alike.
- **Plain HTML, CSS and JavaScript.** Run tests and the terminal checker on Node built-ins (`node:test`, `node:assert/strict`, `node:fs/promises`, `node:path`, `node:child_process`, `node:crypto`), so the repository consists entirely of source files.
- **Bilingual.** Give every user-facing string a `de` and an `en` variant in `i18n.js` and read UI and report text from there.

## Commands

Run Node and `jactionlint` through `mise exec <tool>@latest -- <command>`, which keeps the repository untouched:

```sh
mise exec node@latest -- node --test tests/*.test.cjs       # before every commit
mise exec node@latest -- node verify-report.cjs report.md   # or from stdin
mise exec jactionlint@latest -- jactionlint .github/workflows/test.yml
```

`verify-report.cjs` exits with 0 (`stimmt überein` / `matches`), 1 (`Abweichung` / `mismatch`) or 2 (`ungeprüft` / `unchecked`). An unreadable report or more than one path is an error, not a verdict: the reason goes to `stderr` and the exit code is 3.

## Conventions

- **Modules.** Start each file with `"use strict"` and an IIFE that exposes one global (`NumberHeroes`, `NumberHeroesLanguage`, `ReportProof`) and sets `module.exports` under Node; give new modules the same shape. Write short English comments.
- **Separation.** Keep game logic in `logic.js`, test it there and keep `app.js` thin: `logic.js` works on plain values and a passed-in monotonic clock (`performance.now()`) and checks its deadline whenever an answer is submitted, so it runs under Node as well as in the browser; `document` and `window` belong to `app.js`.
- **Ranking.** Race mode ranks rounds with the status `complete` or `timeout`; mixed mode suspends the whole ranking when a round was aborted.
- **Checksum.** Describe verification as checking whether the supplied report text matches its included checksum. Seal reports with `seal()`, which replaces the marker `@@NUMBERHEROES_PROOF@@` with `NH1.sha256.<64 hex>`; browsers that lack `crypto.subtle` (Safari via `file://`) export the marker `NH1.unchecked`. Update `tests/proof.test.cjs` when changing the report format.
- **CSV.** Keep CRLF as the line ending and keep the BOM and line-ending normalisation in `verify()`.
- **Fallbacks.** The browser falls back to German (`defaultLanguage`), the terminal checker to English.

## Review workflow

- Focus reviews and documentation on the current state and observable behavior. Include historical context only when the user asks for it.
- Reproduce a reported finding before fixing it, and add a regression test for every fix.
- Validate workflow changes with `jactionlint` and pin GitHub Actions to full commit SHAs.
- Keep commits to source and documentation files: `.gitignore` covers `.idea/` and `.opencode/`, and a `mise.toml` gets the same treatment.

## Commits

Follow the Conventional Commits specification for every commit: `type(scope): summary`, with an optional scope naming the area (`fix(verify): …`, `feat(report): …`, `docs(readme): …`) and `!` or a `BREAKING CHANGE:` footer for breaking changes.

- Write the summary in English and in the imperative, starting with the lowercase type, on one line under 72 characters, and leave out the trailing period; use the body to explain what and why.
- Keep one logical change per commit, and give a cleanup or refactor its own commit.

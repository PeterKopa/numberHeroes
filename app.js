"use strict";

const {
  ROWS, Round, selection, makeRounds, equation, groupName, transferQuestion,
  isTrainingRound, finishTraining, makeReport, podiumPlaces, rankingsByRow, practiceCards, roundName, markdown, csv,
} = NumberHeroes;
const { detectLanguage, languageNames, messagesFor } = NumberHeroesLanguage;
const HEROES = ["Flocke", "Funke", "Hoppel", "Moos", "Knopf", "Rudi", "Platsch", "Pinsel"];
const $ = id => document.getElementById(id);
const clock = () => performance.now();
let language;
let text;
let timeFormat;
const displayTime = ms => Number.isFinite(ms) ? timeFormat.format(ms / 1000) + " s" : "—";

let training;
let currentRound;
let timerId;
let report;
let reportRevision = 0;

function selectScreen(name) {
  for (const screen of ["setup", "game", "results"]) $(screen).hidden = screen !== name;
  window.scrollTo(0, 0);
}

function showStage(name) {
  for (const stage of ["ready", "playing", "round-result"]) $(stage).hidden = stage !== name;
}

function heroImage(row) {
  return `assets/hero-${row}.${ROWS.includes(row) ? "png" : "svg"}`;
}

function makeHeroCards() {
  ROWS.forEach((row, index) => {
    const card = document.createElement("label");
    card.className = "hero-card";
    card.dataset.row = row;
    card.innerHTML = `
      <input type="checkbox" name="row" value="${row}" checked>
      <span class="hero-card-inner">
        <span class="hero-art"><img src="${heroImage(row)}" width="64" height="64" alt=""></span>
        <span class="hero-row"></span>
        <span class="hero-name">${HEROES[index]}</span>
      </span>`;
    $("hero-grid").append(card);
  });
}

function changeLanguage(next) {
  language = next;
  text = messagesFor(language);
  timeFormat = new Intl.NumberFormat(language, { maximumFractionDigits: 3 });
  document.documentElement.lang = language;
  document.title = text.pageTitle;
  document.querySelector('meta[name="description"]').content = text.pageDescription;
  $("language").value = language;

  for (const element of document.querySelectorAll("[data-i18n]")) {
    const [key, detail] = element.dataset.i18n.split(".");
    element.textContent = detail ? text[key][detail] : text[key];
  }
  const buildInfo = $("build-info");
  const { commit, tag, release } = buildInfo.dataset;
  if (commit) {
    buildInfo.textContent = release ? text.buildVersion(release) : text.buildCommit(commit, tag);
    buildInfo.hidden = false;
  }
  for (const card of $("hero-grid").children) {
    card.querySelector(".hero-row").textContent = text.tableName(card.dataset.row);
  }
  for (const element of document.querySelectorAll("[data-message]")) {
    element.textContent = text[element.dataset.message];
  }
  $("sign").setAttribute("aria-label", text.toggleSign);
  updateCount();
  $("timer").setAttribute("aria-label", text.timeRemaining);
  updateMode();
  updateLimit();

  if (!$("game").hidden) {
    renderRoundHeading();
    if (isTrainingRound(currentRound)) updateTrack();
    if (!$("playing").hidden) {
      renderQuestion();
      renderTime(clock());
      $("pause").textContent = currentRound.status === "paused" ? text.resume : text.pause;
    }
    if (!$("round-result").hidden) renderRoundResult();
  }
  if (!$("results").hidden) renderReport();
}

function showMessage(id, key) {
  const element = $(id);
  element.textContent = key ? text[key] : "";
  if (key) element.dataset.message = key;
  else delete element.dataset.message;
}

function updateSelection() {
  const values = new FormData($("setup-form"));
  const rows = values.getAll("row").map(Number);
  const { config, error, usesRows, canTransfer } = selection({
    rows, operations: values.getAll("operation"), mode: values.get("mode"),
    questionCount: $("count").valueAsNumber, limitSeconds: $("limit").valueAsNumber,
    negative: $("negative").checked, transfer: $("transfer").checked,
  });
  $("rows").hidden = !usesRows;
  $("toggle-rows").textContent = rows.length === ROWS.length ? text.clearAll : text.selectAll;
  $("selection-count").textContent = error ? text[error] : text.selected(config.groups.length);
  $("setup-start").disabled = Boolean(error);
  $("transfer").disabled = !canTransfer;
  $("transfer").parentElement.hidden = !canTransfer;
  if (!canTransfer) $("transfer").checked = false;
  return error ? null : config;
}

function updateCount() {
  const slider = $("count");
  $("count-output").textContent = text.questions(slider.valueAsNumber);
  slider.setAttribute("aria-valuetext", text.questions(slider.valueAsNumber));
  slider.style.setProperty("--filled", (slider.valueAsNumber - 4) * 25 + "%");
}

function updateMode() {
  const mixed = $("mode-mixed").checked;
  $("count-label").textContent = mixed ? text.questionsPerRound : text.questionsPerTable;
  $("limit-label").textContent = mixed ? text.timePerRound : text.timePerTable;
  updateSelection();
}

function updateLimit() {
  const slider = $("limit");
  $("limit-output").textContent = text.secondsShort(slider.value);
  slider.setAttribute("aria-valuetext", text.seconds(slider.value));
  $("limit-min").textContent = text.secondsShort(slider.min);
  $("limit-max").textContent = text.secondsShort(slider.max);
  const progress = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
  slider.style.setProperty("--filled", progress * 100 + "%");
}

function startTraining(event) {
  event.preventDefault();
  const config = updateSelection();
  if (!config) return;
  const rounds = makeRounds(config);
  training = {
    date: new Date().toISOString(), config, index: 0, log: [], rounds,
  };
  selectScreen("game");
  prepareTrainingRound();
}

function prepareTrainingRound() {
  const round = training.rounds[training.index];
  training.log.push(round);
  prepareRound(round);
}

function prepareRound(round) {
  currentRound = round;
  renderRoundHeading();
  $("transfer-skip").hidden = round.mode !== "transfer";
  $("race-track").hidden = !isTrainingRound(round);
  if (isTrainingRound(round)) {
    $("runner").src = heroImage(round.tasks[0].group);
    updateTrack();
  }
  showStage("ready");
  $("round-start").focus();
}

function renderRoundHeading() {
  const round = currentRound;
  $("end-training").textContent = round.mode === "practice" ? text.viewResults : text.endTraining;
  if (round.mode === "transfer") {
    $("game-title").textContent = text.bonus;
    $("ready-title").textContent = text.bonusReady;
    $("ready-copy").textContent = text.bonusCopy;
    $("round-start").textContent = text.startBonus;
    return;
  }
  if (round.mode === "practice") {
    $("game-title").textContent = text.practiceTitle;
    $("ready-title").textContent = text.practiceReady;
    $("ready-copy").textContent = `${text.questions(round.tasks.length)} · ${text.untimed}`;
    $("round-start").textContent = text.startPractice;
    return;
  }
  const mixed = round.mode === "mixed";
  $("game-title").textContent = mixed ? text.mixedProgress(round.roundNumber, training.rounds.length) : roundName(round, language);
  $("ready-title").textContent = mixed ? text.readyMixed : text.readyHero(HEROES[round.row - 2] ?? groupName(round.row, language));
  $("ready-copy").textContent = `${text.questions(round.tasks.length)} · ${text.seconds(round.limitSeconds)}`;
  $("round-start").textContent = text.startRound;
}

function updateTrack() {
  const correct = currentRound.tasks.filter(task => task.status === "correct").length;
  const track = $("race-track");
  track.style.setProperty("--progress", correct / currentRound.tasks.length);
  $("track-text").textContent = text.track(correct, currentRound.tasks.length);
}

function renderQuestion() {
  const task = currentRound.tasks[currentRound.index];
  if (currentRound.mode === "mixed") $("runner").src = heroImage(task.group);
  const question = text.questionNumber(currentRound.index + 1, currentRound.tasks.length);
  $("question-number").textContent = question;
  $("equation").textContent = equation(task, language) + " = ?";
  $("answer").setAttribute("aria-label", text.answerLabel(equation(task, language, true), question));
}

function showQuestion() {
  renderQuestion();
  $("answer").value = "";
  $("sign").hidden = !training.config.negative;
  syncSign();
  $("answer").removeAttribute("aria-invalid");
  showMessage("answer-error");
  $("answer").focus();
}

function syncTime(now = clock()) {
  currentRound.tick(now);
  if (currentRound.status === "timeout") {
    showRoundResult();
    return;
  }
  renderTime(now);
}

function renderTime(now) {
  const remaining = currentRound.remaining(now);
  const timer = $("timer");
  if (remaining === null) {
    timer.textContent = text.untimed;
    timer.classList.remove("time-low");
    return;
  }
  const seconds = Math.ceil(remaining / 1000);
  const display = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  if (timer.textContent !== display) timer.textContent = display;
  timer.classList.toggle("time-low", seconds <= 10);
}

function startRound() {
  if (currentRound.status !== "waiting") return;
  const now = clock();
  currentRound.start(now);
  if (!isTrainingRound(currentRound)) training.log.push(currentRound);
  showStage("playing");
  $("paused").hidden = true;
  $("answer-form").hidden = false;
  $("pause").textContent = text.pause;
  showQuestion();
  syncTime(now);
  clearInterval(timerId);
  timerId = setInterval(syncTime, 80);
}

function answerQuestion(event) {
  event.preventDefault();
  const now = clock();
  const answer = $("answer").value.trim();
  if (currentRound.submit(answer, now)) {
    if (isTrainingRound(currentRound)) updateTrack();
    if (currentRound.status === "complete") {
      showRoundResult();
    } else {
      showQuestion();
      syncTime(now);
    }
    return;
  }
  if (currentRound.status === "timeout") showRoundResult();
  else if (currentRound.status === "running") {
    $("answer").setAttribute("aria-invalid", "true");
    showMessage("answer-error", "answerError");
    $("answer").focus();
  }
}

function pauseRound() {
  const now = clock();
  if (currentRound.status === "paused") {
    currentRound.resume(now);
    $("pause").textContent = text.pause;
    $("paused").hidden = true;
    $("answer-form").hidden = false;
    $("answer").focus();
  } else {
    currentRound.pause(now);
    if (currentRound.status === "paused") {
      $("pause").textContent = text.resume;
      $("paused").hidden = false;
      $("answer-form").hidden = true;
    }
  }
  syncTime(now);
}

function showRoundResult() {
  clearInterval(timerId);
  renderRoundResult();
  showStage("round-result");
  $("after-round").focus();
}

function renderRoundResult() {
  const round = currentRound.summary(clock());
  $("result-title").textContent = text.roundResult[round.status];
  $("result-summary").textContent = text.roundScore(round.counts.correct, round.tasks.length);
  $("result-tasks").replaceChildren(...round.tasks.map(task => {
    const item = document.createElement("li");
    item.className = "result-" + task.status;
    const calculation = document.createElement("strong");
    calculation.textContent = equation(task, language) + " = " + task.expected;
    const detail = document.createElement("span");
    detail.textContent = task.status === "wrong" ? text.yourAnswer(task.answer) : text.status[task.status];
    item.append(calculation, detail);
    return item;
  }));
  $("after-round").textContent = round.mode === "practice" || training.index === training.rounds.length - 1
    ? text.viewResults : text.next;
}

function moveToNextTrainingRound() {
  training.index++;
  prepareTrainingRound();
}

function afterRound() {
  if (currentRound.mode === "practice" || training.index === training.rounds.length - 1) {
    showReport();
  } else if (isTrainingRound(currentRound) && training.config.transfer) {
    const transfer = new Round({ mode: "transfer", questions: [transferQuestion(training.index)] });
    prepareRound(transfer);
  } else {
    moveToNextTrainingRound();
  }
}

function endTraining() {
  clearInterval(timerId);
  finishTraining(training, currentRound, clock());
  showReport();
}

function resultTable(headers, rows, caption) {
  const table = document.createElement("table");
  if (caption) table.createCaption().textContent = caption;
  const header = table.createTHead().insertRow();
  for (const title of headers) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = title;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  return table;
}

function showRowResults() {
  const container = $("ranking");
  container.replaceChildren();
  if (report.config.mode === "mixed") {
    const aborted = report.rounds.some(round => round.mode === "mixed" && round.status === "aborted");
    $("ranking-explanation").textContent = aborted && !report.ranking.length ? text.mixedAborted : text.mixedTime;
    const rankedRows = rankingsByRow(report.ranking);
    const rows = report.rowResults.map(entry => [
      rankedRows.get(entry.row)?.rank ?? "—", groupName(entry.row, language, true), entry.correct, entry.wrong,
      entry.shown + entry.unseen, displayTime(entry.correctResponseMs),
    ]);
    container.append(resultTable([text.place, text.table, text.status.correct, text.status.wrong, text.open, text.time], rows));
    return;
  }
  $("ranking-explanation").textContent = text.roundTime;
  const ranked = rankingsByRow(report.ranking);
  const times = new Map(report.rounds.filter(round => round.mode === "race").map(round => [round.row, round.activeMs]));
  const rows = [...report.rowResults].sort((a, b) => (ranked.get(a.row)?.rank ?? Infinity) - (ranked.get(b.row)?.rank ?? Infinity));
  container.append(resultTable([text.place, text.table, text.status.correct, text.time], rows.map(entry => [
    ranked.get(entry.row)?.rank ?? "—", groupName(entry.row, language, true), entry.correct, displayTime(times.get(entry.row)),
  ]), text.tableQuestionCount(report.config.questionCount)));
}

function showPodium() {
  const places = podiumPlaces(report);
  $("podium").hidden = places.length === 0;
  $("empty-podium").hidden = places.length > 0;
  $("podium").replaceChildren(...places.map(({ rank, rows }) => {
    const place = document.createElement("li");
    place.className = "podium-place place-" + rank;
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = text.place + " " + rank;
    const team = document.createElement("ul");
    team.className = "podium-team";
    team.setAttribute("role", "list");
    for (const { row, correct, questionCount, correctResponseMs, activeMs } of rows) {
      const figure = document.createElement("li");
      figure.className = "podium-hero";
      const image = document.createElement("img");
      image.src = heroImage(row);
      image.alt = "";
      image.width = 64;
      image.height = 64;
      const name = document.createElement("strong");
      name.textContent = groupName(row, language);
      const score = document.createElement("span");
      score.textContent = text.tableScore(correct, questionCount);
      const time = document.createElement("span");
      time.className = "podium-time";
      time.textContent = displayTime(correctResponseMs ?? activeMs);
      figure.append(image, name, score, time);
      team.append(figure);
    }
    const step = document.createElement("div");
    step.className = "podium-step";
    step.setAttribute("aria-hidden", "true");
    step.textContent = rank;
    place.append(label, team, step);
    return place;
  }));
}

function showPractice() {
  const cards = practiceCards(report);
  const remaining = cards.filter(task => task.state !== "solved").length;
  const icons = { open: "…", retry: "↻", solved: "✓" };
  $("practice-list").hidden = cards.length === 0;
  $("practice-list").replaceChildren(...cards.map(task => {
    const card = document.createElement("li");
    card.className = "practice-card practice-" + task.state;
    const icon = document.createElement("span");
    icon.className = "practice-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = icons[task.state];
    const calculation = document.createElement("strong");
    calculation.textContent = equation(task, language) + (task.state === "solved" ? " = " + task.expected : "");
    const label = document.createElement("span");
    label.className = "practice-label";
    label.textContent = text.practiceState[task.state];
    card.append(icon, calculation, label);
    return card;
  }));
  const description = remaining ? text.practiceRemaining(remaining) : (cards.length ? text.allPractised : text.noPractice);
  $("practice-description").textContent = description;
  $("start-practice").hidden = remaining === 0;
}

function showReport() {
  report = makeReport(training.date, training.config, training.log, clock());
  renderReport();
  selectScreen("results");
  $("results-title").focus();
}

function renderReport() {
  const { correct, wrong, shown, unseen } = report.totals;
  $("results-score").textContent = text.score(correct, correct + wrong + shown + unseen);
  showPodium();
  showRowResults();
  showPractice();
  updateReportText();
}

const formats = {
  Markdown: {
    render: (data, proof, locale) => {
      const body = markdown(data, locale);
      if (!proof) return body;
      const labels = messagesFor(locale).report;
      return body + `\n${labels.checksum}: ${proof.checksum}\n`;
    },
    extension: "md", mime: "text/markdown",
  },
  JSON: {
    render: (data, proof, locale) => {
      if (!proof) return JSON.stringify(data, null, 2);
      const fields = locale === "en" ? { checksum: proof.checksum } : { pruefsumme: proof.checksum };
      return JSON.stringify({ ...data, ...fields }, null, 2);
    },
    extension: "json", mime: "application/json",
  },
  CSV: { render: csv, extension: "csv", mime: "text/csv" },
};

async function updateReportText() {
  const revision = ++reportRevision;
  const data = report;
  const locale = language;
  const format = formats[$("report-format").value];
  const field = $("report-text");
  field.value = "";
  $("copy-report").disabled = true;
  $("download-report").disabled = true;
  $("copy-status").textContent = "";
  showMessage("checksum-status", "checksumPending");
  let contents;
  let status = "checksumReady";
  try {
    const proof = { checksum: ReportProof.marker };
    contents = await ReportProof.seal(format.render(data, proof, locale));
  } catch {
    const proof = { checksum: ReportProof.uncheckedMarker };
    contents = format.render(data, proof, locale);
    status = "checksumUnavailable";
  }
  if (revision !== reportRevision) return;
  field.value = contents;
  showMessage("checksum-status", status);
  $("copy-report").disabled = false;
  $("download-report").disabled = false;
}

async function verifyReport(event) {
  event.preventDefault();
  const field = $("verify-text");
  const input = field.value;
  showMessage("verify-status", "verifyPending");
  const messages = { valid: "verifyValid", invalid: "verifyInvalid", missing: "verifyMissing", unchecked: "verifyUnchecked" };
  let message;
  try {
    message = messages[await ReportProof.verify(input)];
  } catch {
    message = "verifyUnavailable";
  }
  if ($("verify-dialog").open && input === field.value) showMessage("verify-status", message);
}

async function copyReport() {
  const field = $("report-text");
  try {
    await navigator.clipboard.writeText(field.value);
    $("copy-status").textContent = text.copied;
  } catch {
    field.focus();
    field.select();
    const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ + C" : text.controlKey + " + C";
    $("copy-status").textContent = text.copyFallback(shortcut);
  }
}

function downloadReport() {
  const format = formats[$("report-format").value];
  const prefix = format.extension === "csv" ? "\uFEFF" : "";
  const url = URL.createObjectURL(new Blob([prefix, $("report-text").value], { type: format.mime + ";charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${text.downloadName}-${report.date.slice(0, 10)}.${format.extension}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

makeHeroCards();
for (const [locale, name] of Object.entries(languageNames)) {
  const option = new Option(name, locale);
  option.lang = locale;
  $("language").append(option);
}
changeLanguage(detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]));

$("language").addEventListener("change", event => changeLanguage(event.target.value));
$("rules-button").addEventListener("click", () => $("rules").showModal());
function syncSign() {
  $("sign").setAttribute("aria-pressed", String(/^[-−]/.test($("answer").value)));
}

$("answer").addEventListener("input", syncSign);
$("sign").addEventListener("pointerdown", event => event.preventDefault());
$("sign").addEventListener("click", () => {
  const field = $("answer");
  field.value = /^[-−]/.test(field.value) ? field.value.slice(1) : "-" + field.value;
  syncSign();
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
});
$("count").addEventListener("input", updateCount);
$("setup-form").addEventListener("change", event => {
  updateMode();
});
$("toggle-rows").addEventListener("click", () => {
  const checked = $("setup-form").querySelectorAll('input[name="row"]:checked').length;
  for (const field of $("hero-grid").querySelectorAll("input")) field.checked = checked !== ROWS.length;
  updateSelection();
});
$("limit").addEventListener("input", updateLimit);
$("setup-form").addEventListener("submit", startTraining);
$("round-start").addEventListener("click", startRound);
$("answer-form").addEventListener("submit", answerQuestion);
$("pause").addEventListener("click", pauseRound);
$("abort").addEventListener("click", () => {
  currentRound.abort(clock());
  showRoundResult();
});
$("transfer-skip").addEventListener("click", moveToNextTrainingRound);
$("after-round").addEventListener("click", afterRound);
$("end-training").addEventListener("click", endTraining);
$("report-format").addEventListener("change", updateReportText);
$("copy-report").addEventListener("click", copyReport);
$("download-report").addEventListener("click", downloadReport);
$("privacy-button").addEventListener("click", () => $("privacy-dialog").showModal());
$("verify-button").addEventListener("click", () => {
  $("verify-dialog").showModal();
  showMessage("verify-status");
});
$("verify-close").addEventListener("click", () => $("verify-dialog").close());
$("verify-form").addEventListener("submit", verifyReport);
$("verify-text").addEventListener("input", () => showMessage("verify-status"));
$("new-training").addEventListener("click", () => {
  $("ranking-details").open = false;
  $("report-details").open = false;
  selectScreen("setup");
  $("welcome-title").setAttribute("tabindex", "-1");
  $("welcome-title").focus();
});
$("start-practice").addEventListener("click", () => {
  const questions = practiceCards(report)
    .filter(task => task.state !== "solved")
    .map(({ state, ...question }) => question);
  if (!questions.length) return;
  const round = new Round({ mode: "practice", questions });
  selectScreen("game");
  prepareRound(round);
});

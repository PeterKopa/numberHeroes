"use strict";

const NumberHeroes = (() => {
  const ROWS = Object.freeze([2, 3, 4, 5, 6, 7, 8, 9]);
  const TRANSFERS = [[14, 6], [23, 4], [16, 5], [21, 7], [18, 3], [26, 4], [12, 8]];
  const { messagesFor } = typeof module !== "undefined" && module.exports ? require("./i18n.js") : NumberHeroesLanguage;

  function problem(left, right) {
    return { left, right, expected: left * right };
  }

  function shuffle(items, random) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  }

  const OPERATIONS = ["multiply", "divide", "add", "subtract"];
  const validCount = count => Number.isInteger(count) && count >= 4 && count <= 8;

  function selection({ operations = ["multiply"], rows = [], mode = "race", questionCount = 5,
    negative = false, limitSeconds = 60, transfer = false }) {
    const usesRows = operations.some(op => op === "multiply" || op === "divide");
    const activeRows = usesRows ? ROWS.filter(row => rows.includes(row)) : [];
    const groups = [...activeRows, ...["add", "subtract"].filter(op => operations.includes(op))];
    const canTransfer = operations.includes("multiply") && activeRows.length >= 2;
    const config = { operations: [...operations], rows: activeRows, groups, mode, questionCount, limitSeconds,
      negative, transfer: transfer && canTransfer };
    let error = null;
    if (!operations.length || operations.some(op => !OPERATIONS.includes(op))) error = "selectOperation";
    else if (usesRows && !activeRows.length) error = "selectOne";
    else if (mode === "mixed" && groups.length < 2) error = "selectTwo";
    else if (!validCount(questionCount) || !Number.isInteger(limitSeconds) || limitSeconds < 10 || limitSeconds > 120 ||
      !["race", "mixed"].includes(mode) || typeof negative !== "boolean") error = "invalidSettings";
    return { config, error, usesRows, canTransfer };
  }

  function crossesTen(operator, left, right) {
    const second = operator === "subtract" ? -right : right;
    const a = Math.abs(left), b = Math.abs(second);
    if (Math.sign(left) === Math.sign(second)) return a % 10 + b % 10 >= 10;
    return Math.max(a, b) % 10 < Math.min(a, b) % 10;
  }

  // Build each finite pool once. Store only one order for commutative sums.
  const pools = new Map();
  function additiveQuestions(operator, count, negative, random) {
    const key = operator + negative;
    if (!pools.has(key)) {
      const pool = { positive: [], negative: [] };
      const min = negative ? -100 : 1;
      for (let left = min; left <= 100; left++) {
        for (let right = operator === "add" ? left : min; right <= 100; right++) {
          if (!left || !right || !crossesTen(operator, left, right)) continue;
          const expected = operator === "add" ? left + right : left - right;
          if (expected > 100 || expected < (negative ? -100 : 0)) continue;
          pool[expected < 0 ? "negative" : "positive"].push({ operator, group: operator, left, right, expected });
        }
      }
      pools.set(key, pool);
    }
    const pool = pools.get(key);
    const negatives = negative ? Math.floor(count / 2) + (count % 2 && random() < 0.5 ? 1 : 0) : 0;
    function sample(items, amount) {
      const available = [...items];
      return Array.from({ length: amount }, () => {
        const [task] = available.splice(Math.floor(random() * available.length), 1);
        if (operator === "add" && random() < 0.5) return { ...task, left: task.right, right: task.left };
        return { ...task };
      });
    }
    return shuffle([...sample(pool.positive, count - negatives), ...sample(pool.negative, negatives)], random);
  }

  function signPatterns(count, random) {
    const positive = [[1, 1], [-1, -1]], negative = [[1, -1], [-1, 1]];
    const all = [...positive, ...negative];
    const extra = count === 6 ? [shuffle(positive, random)[0], shuffle(negative, random)[0]]
      : shuffle(all, random).slice(0, count - 4);
    return shuffle([...all, ...extra], random);
  }

  function makeQuestions(row, count, random = Math.random, { operations = ["multiply"], negative = false } = {}) {
    if (!validCount(count)) throw new RangeError("Expected 4–8 questions.");
    if (row === "add" || row === "subtract") return additiveQuestions(row, count, negative, random);
    const types = shuffle(["multiply", "divide"].filter(op => operations.includes(op)), random);
    if (!ROWS.includes(row) || !types.length) throw new RangeError("Expected a table and an operation.");
    const operators = Array.from({ length: count }, (_, i) => types[i % types.length]);
    const factors = shuffle(ROWS, random);
    // Keep squares out of two-question sets so both directions are visible.
    const square = factors.indexOf(row);
    if (square < count && operators.filter(op => op === operators[square]).length === 2) {
      [factors[square], factors[count]] = [factors[count], factors[square]];
    }
    const directions = new Map(types.map(op => [op, random() < 0.5]));
    const signs = negative ? signPatterns(count, random) : [];
    return operators.map((operator, i) => {
      const forward = directions.get(operator);
      directions.set(operator, !forward);
      const [a, b] = forward ? [row, factors[i]] : [factors[i], row];
      const [x, y] = signs[i] ?? [1, 1];
      const division = operator === "divide";
      const left = x * (division ? a * b : a);
      const right = y * (division ? a : b);
      return { operator, group: row, row, left, right, expected: division ? left / right : left * right };
    });
  }

  function makeRounds(settings, random = Math.random) {
    const { config, error } = selection(settings);
    if (error) throw new RangeError(error);
    const { groups, mode, limitSeconds, questionCount } = config;
    if (mode === "mixed") {
      return makeMixedRounds(groups, questionCount, random, config).map((questions, i) =>
        new Round({ questions, mode, limitSeconds, roundNumber: i + 1 }));
    }
    return groups.map(row => new Round({ row, limitSeconds, questions: makeQuestions(row, questionCount, random, config) }));
  }

  function arrangeMixedRound(counts, total, previousLast, random) {
    const sequence = [];
    function fill() {
      if (sequence.length === total) return true;
      const candidates = shuffle([...counts.keys()].filter(row => counts.get(row) > 0), random);
      candidates.sort((a, b) => counts.get(b) - counts.get(a));
      for (const row of candidates) {
        if (row === sequence.at(-1) || (sequence.length === 0 && row === previousLast)) continue;
        counts.set(row, counts.get(row) - 1);
        sequence.push(row);
        if (fill()) return true;
        sequence.pop();
        counts.set(row, counts.get(row) + 1);
      }
      return false;
    }
    if (!fill()) throw new Error("Could not arrange a mixed round.");
    return sequence;
  }

  function makeMixedRounds(rows, count, random = Math.random, config) {
    if (rows.length < 2 || new Set(rows).size !== rows.length) {
      throw new RangeError("Expected at least two different tables.");
    }
    const questionsByRow = new Map(rows.map(row => [row, makeQuestions(row, count, random, config)]));
    const order = shuffle(rows, random);
    const base = Math.floor(count / order.length);
    const extras = count % order.length;
    const used = new Map(rows.map(row => [row, 0]));
    const rounds = [];
    let previousLast = null;
    let cycleOffset = 0;
    for (let roundIndex = 0; roundIndex < order.length; roundIndex++) {
      const counts = new Map(order.map(row => [row, base]));
      const shift = (roundIndex * extras) % order.length;
      // Start each new rotation one row later to avoid repeating the same extra groups.
      if (roundIndex > 0 && shift === 0) cycleOffset++;
      for (let offset = 0; offset < extras; offset++) {
        const row = order[(shift + cycleOffset + offset) % order.length];
        counts.set(row, counts.get(row) + 1);
      }
      const sequence = arrangeMixedRound(counts, count, previousLast, random);
      rounds.push(sequence.map(row => {
        const index = used.get(row);
        used.set(row, index + 1);
        return questionsByRow.get(row)[index];
      }));
      previousLast = sequence.at(-1);
    }
    return rounds;
  }

  function transferQuestion(index) {
    return problem(...TRANSFERS[index % TRANSFERS.length]);
  }

  class Round {
    constructor({ questions, mode = "race", row = null, roundNumber = null, limitSeconds = null }) {
      this.mode = mode;
      this.row = row;
      this.roundNumber = roundNumber;
      this.limitSeconds = limitSeconds;
      this.tasks = questions.map(question => ({
        ...question, answer: null, status: "unseen", responseMs: null,
      }));
      this.index = 0;
      this.status = "waiting";
      this.activeMs = 0;
      this.pausedMs = 0;
      this.pauses = [];
      this.segmentStart = null;
      this.deadline = null;
      this.pauseStart = null;
      this.shownAt = null;
    }

    start(now) {
      if (this.status !== "waiting") return;
      this.status = "running";
      this.segmentStart = now;
      this.deadline = this.limitSeconds === null ? null : now + this.limitSeconds * 1000;
      this.showQuestion(now);
    }

    elapsed(now) {
      if (this.status !== "running") return this.activeMs;
      return this.activeMs + Math.min(now, this.deadline ?? now) - this.segmentStart;
    }

    remaining(now) {
      if (this.limitSeconds === null) return null;
      return Math.max(0, this.limitSeconds * 1000 - this.elapsed(now));
    }

    showQuestion(now) {
      this.tasks[this.index].status = "shown";
      this.shownAt = this.elapsed(now);
    }

    tick(now) {
      if (this.status === "running" && this.deadline !== null && now >= this.deadline) {
        this.finish("timeout", this.deadline);
      }
    }

    submit(value, now) {
      this.tick(now);
      value = String(value).trim().replace(/^−/, "-");
      if (this.status !== "running" || !/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
        return false;
      }
      const task = this.tasks[this.index];
      task.answer = Number(value) || 0;
      task.status = task.answer === task.expected ? "correct" : "wrong";
      task.responseMs = Math.round(this.elapsed(now) - this.shownAt);
      this.index++;
      if (this.index === this.tasks.length) this.finish("complete", now);
      else this.showQuestion(now);
      return true;
    }

    pause(now) {
      this.tick(now);
      if (this.status !== "running") return;
      this.activeMs = this.elapsed(now);
      this.pauseStart = now;
      this.status = "paused";
    }

    recordPause(now) {
      const duration = now - this.pauseStart;
      this.pauses.push({ afterActiveMs: Math.round(this.activeMs), durationMs: Math.round(duration) });
      this.pausedMs += duration;
      this.pauseStart = null;
    }

    resume(now) {
      if (this.status !== "paused") return;
      this.recordPause(now);
      this.deadline = this.limitSeconds === null ? null : now + this.remaining(now);
      this.segmentStart = now;
      this.status = "running";
    }

    abort(now) {
      this.tick(now);
      if (["waiting", "running", "paused"].includes(this.status)) {
        this.finish("aborted", now);
      }
    }

    finish(status, now) {
      this.activeMs = this.elapsed(now);
      if (this.status === "paused") this.recordPause(now);
      const task = this.tasks[this.index];
      if (task?.status === "shown") task.responseMs = Math.round(this.activeMs - this.shownAt);
      this.status = status;
    }

    summary(now) {
      const counts = { correct: 0, wrong: 0, shown: 0, unseen: 0 };
      for (const task of this.tasks) counts[task.status]++;
      return {
        mode: this.mode, row: this.row, roundNumber: this.roundNumber,
        status: this.status, limitSeconds: this.limitSeconds,
        activeMs: Math.round(this.elapsed(now)), pausedMs: Math.round(this.pausedMs),
        pauses: this.pauses.map(pause => ({ ...pause })), counts,
        tasks: this.tasks.map(task => ({ ...task })),
      };
    }
  }

  function rankByCorrectCountAndTime(entries, timeField) {
    const compare = (a, b) => b.correct - a.correct || a[timeField] - b[timeField];
    const sorted = [...entries].sort(compare);
    let rank = 0;
    return sorted.map((entry, index) => {
      if (index === 0 || compare(entry, sorted[index - 1]) !== 0) rank = index + 1;
      return { ...entry, rank };
    });
  }

  function rankRaces(rounds) {
    const groups = new Map();
    for (const round of rounds) {
      if (round.mode !== "race" || !round.counts.correct || !["complete", "timeout"].includes(round.status)) continue;
      const size = round.tasks.length;
      if (!groups.has(size)) groups.set(size, []);
      groups.get(size).push({ row: round.row, correct: round.counts.correct, activeMs: round.activeMs });
    }
    return [...groups].sort(([a], [b]) => a - b).map(([questionCount, members]) => ({
      questionCount, rows: rankByCorrectCountAndTime(members, "activeMs"),
    }));
  }

  function rankMixedRows(rowResults, questionCount, rounds) {
    const aborted = rounds.some(round => round.mode === "mixed" && round.status === "aborted");
    if (aborted) return [];
    const eligible = rowResults.filter(({ correct, wrong, shown, unseen }) =>
      correct > 0 && correct + wrong + shown + unseen === questionCount);
    if (!eligible.length) return [];
    const entries = eligible.map(({ row, correct, correctResponseMs }) => ({ row, correct, correctResponseMs }));
    return [{ questionCount, rows: rankByCorrectCountAndTime(entries, "correctResponseMs") }];
  }

  function rankingsByRow(ranking) {
    return new Map(ranking.flatMap(group => group.rows.map(entry => [entry.row, entry])));
  }

  function podiumPlaces(report) {
    const group = report.ranking.find(group => group.questionCount === report.config.questionCount);
    if (!group) return [];
    const places = new Map();
    for (const entry of group.rows) {
      if (entry.correct === 0 || entry.rank > 3) break;
      if (!places.has(entry.rank)) places.set(entry.rank, []);
      places.get(entry.rank).push({ ...entry, questionCount: group.questionCount });
    }
    return [...places].map(([rank, rows]) => ({ rank, rows }));
  }

  function isTrainingRound(round) {
    return round.mode === "race" || round.mode === "mixed";
  }

  function taskRow(round, task) {
    return task.group ?? task.row ?? round.row ?? task.left;
  }

  function combinationKey(task) {
    const { operator = "multiply", left, right } = task;
    const swap = (operator === "add" || operator === "multiply") && left > right;
    return JSON.stringify(swap ? [operator, right, left] : [operator, left, right]);
  }

  function practiceQuestions(rounds) {
    const combinations = new Map();
    for (const round of rounds) {
      if (!isTrainingRound(round)) continue;
      for (const task of round.tasks) {
        if (!["wrong", "shown"].includes(task.status)) continue;
        const key = combinationKey(task);
        if (!combinations.has(key)) {
          const { status, responseMs, answer, ...question } = task;
          combinations.set(key, question);
        }
      }
    }
    return [...combinations.values()];
  }

  function practiceCards(report) {
    const cards = new Map(report.review.map(task => [combinationKey(task), { ...task, state: "open" }]));
    for (const round of report.rounds) {
      for (const task of round.tasks) {
        const card = cards.get(combinationKey(task));
        if (!card) continue;
        if (round.mode === "practice" && task.status === "correct") card.state = "solved";
        if ((isTrainingRound(round) || round.mode === "practice") && task.status === "wrong") card.state = "retry";
      }
    }
    return [...cards.values()];
  }

  function finishTraining(training, currentRound, now) {
    currentRound.abort(now);
    if (!training.log.includes(currentRound)) training.log.push(currentRound);
    if (currentRound.mode === "practice") return training;
    for (const round of training.rounds.slice(training.index + 1)) {
      round.abort(now);
      if (!training.log.includes(round)) training.log.push(round);
    }
    return training;
  }

  function makeReport(date, config, rounds, now) {
    config = selection(config).config;
    const summaries = rounds.map(round => round.summary(now));
    for (const round of summaries.filter(isTrainingRound)) {
      for (const task of round.tasks) {
        task.operator ??= "multiply";
        task.group = taskRow(round, task);
        if (ROWS.includes(task.group)) task.row = task.group;
      }
    }
    const totals = { correct: 0, wrong: 0, shown: 0, unseen: 0 };
    const resultsByRow = new Map(config.groups.map(row => [row, { row, ...totals, correctResponseMs: null }]));
    for (const round of summaries.filter(isTrainingRound)) {
      for (const status of Object.keys(totals)) totals[status] += round.counts[status];
      for (const task of round.tasks) {
        const entry = resultsByRow.get(taskRow(round, task));
        entry[task.status]++;
        if (task.status === "correct") entry.correctResponseMs = (entry.correctResponseMs ?? 0) + task.responseMs;
      }
    }
    const rowResults = [...resultsByRow.values()];
    const ranking = config.mode === "mixed" ? rankMixedRows(rowResults, config.questionCount, summaries) : rankRaces(summaries);
    return {
      date, config: { ...config, rows: [...config.rows] }, totals, ranking, rowResults,
      review: practiceQuestions(summaries), rounds: summaries,
    };
  }

  function groupName(group, language = "de", short = false) {
    const text = messagesFor(language);
    return text.groupNames[group] ?? (short ? text.tableShort(group) : text.tableName(group));
  }

  function equation({ operator = "multiply", left, right }, language = "de", spoken = false) {
    const text = messagesFor(language);
    const number = n => spoken && n < 0 ? text.spoken.negative + " " + Math.abs(n) : n;
    return [number(left), (spoken ? text.spoken : text.symbols)[operator], number(right)].join(" ");
  }

  function roundName(round, language = "de") {
    const text = messagesFor(language);
    if (round.mode === "mixed") return text.mixedRound(round.roundNumber);
    return round.mode === "race" ? groupName(round.row, language) : text.mode[round.mode];
  }

  function markdown(report, language = "de") {
    const text = messagesFor(language);
    const labels = text.report;
    const { date, config, totals, ranking, rowResults, review, rounds } = report;
    const mixed = config.mode === "mixed";
    const tableRow = cells => "| " + cells.join(" | ") + " |";
    const tableHeader = columns => [tableRow(columns), tableRow(columns.map(() => "---"))];
    const lines = [
      "# " + labels.title, "",
      "- " + labels.date + ": " + date,
      "- " + text.gameMode + ": " + text.mode[mixed ? "mixed" : "race"],
      "- " + text.operations + ": " + config.operations.map(op => text.operation[op]).join(", "),
      "- " + text.groups + ": " + config.groups.map(group => groupName(group, language)).join(", "),
      "- " + text.negative + ": " + (config.negative ? labels.yes : labels.no),
      "- " + labels.settings + ": " + labels.setup(config.questionCount, mixed, config.limitSeconds, config.transfer),
      "- " + (mixed ? labels.mixedTotals : labels.raceTotals) + ": " + labels.totals(totals), "",
    ];
    if (mixed) {
      const rankedRows = rankingsByRow(ranking);
      lines.push("## " + labels.rowResults, "", labels.tieRule, "", ...tableHeader(labels.mixedHeaders));
      for (const entry of rowResults) {
        const rank = rankedRows.get(entry.row)?.rank ?? "—";
        lines.push(tableRow([
          rank, groupName(entry.row, language, true), entry.correct, entry.wrong, entry.shown, entry.unseen, entry.correctResponseMs ?? "—",
        ]));
      }
      lines.push("");
    } else {
      lines.push("## " + labels.ranking, "");
      if (!ranking.length) lines.push(labels.unranked, "");
      for (const group of ranking) {
        lines.push("### " + text.tableQuestionCount(group.questionCount), "", ...tableHeader(labels.rankingHeaders));
        for (const entry of group.rows) {
          lines.push(tableRow([entry.rank, groupName(entry.row, language, true), entry.correct, entry.activeMs]));
        }
        lines.push("");
      }
    }
    lines.push("## " + labels.review, "", review.map(task => equation(task, language)).join(", ") || labels.noReview, "");
    for (const round of rounds) {
      lines.push("## " + roundName(round, language), "", "- " + labels.status + ": " + text.status[round.status],
        "- " + labels.limit + ": " + (round.limitSeconds === null ? labels.noLimit : round.limitSeconds + " s"),
        "- " + labels.active + ": " + round.activeMs + " ms",
        "- " + labels.pauses + ": " + labels.pauseCount(round.pauses.length, round.pausedMs),
        "- " + labels.tasks + ": " + labels.totals(round.counts));
      for (const pause of round.pauses) {
        lines.push("  - " + labels.pauseDetail(pause.afterActiveMs, pause.durationMs));
      }
      lines.push("", ...tableHeader([text.operator, ...labels.taskHeadersMixed]));
      for (const task of round.tasks) {
        const cells = [
          equation(task, language), task.expected, task.answer ?? "—", text.status[task.status], task.responseMs ?? "—",
        ];
        cells.unshift(text.operation[task.operator ?? "multiply"], task.group == null ? "—" : groupName(task.group, language, true));
        lines.push(tableRow(cells));
      }
      lines.push("");
    }
    return lines.join("\n");
  }

  function csv(report, proof, language = "de") {
    const text = messagesFor(language);
    const labels = text.report;
    const mixed = report.config.mode === "mixed";
    const rows = [[...labels.csvHeaders(mixed), text.operations, text.groups, text.negative, text.operator, text.groupId]];
    const review = new Set(report.review.map(combinationKey));
    const rankedRows = rankingsByRow(report.ranking);
    report.rounds.forEach((round, index) => {
      for (const task of round.tasks) {
        const row = isTrainingRound(round) ? taskRow(round, task) : null;
        const ranking = rankedRows.get(row);
        const suggested = row !== null && review.has(combinationKey(task)) && ["wrong", "shown"].includes(task.status);
        rows.push([
          report.date, text.mode[mixed ? "mixed" : "race"], report.config.rows.join(" "),
          report.config.questionCount, report.config.limitSeconds, report.config.transfer ? labels.yes : labels.no,
          index + 1, round.mode === "race" ? labels.race : text.mode[round.mode],
          row, text.status[round.status],
          round.limitSeconds, round.activeMs, round.pauses.length, round.pausedMs, JSON.stringify(round.pauses),
          round.counts.correct, round.counts.wrong, round.counts.shown, round.counts.unseen,
          ranking?.rank, ranking?.correctResponseMs ?? ranking?.activeMs,
          equation(task, language), task.expected, task.answer, text.status[task.status], task.responseMs,
          suggested ? labels.yes : labels.no,
          report.config.operations.join(" "), report.config.groups.join(" "), report.config.negative ? labels.yes : labels.no,
          task.operator ?? "multiply", task.group,
        ]);
      }
    });
    if (proof) {
      rows[0].push(labels.checksum);
      for (let index = 1; index < rows.length; index++) {
        rows[index].push(index === 1 ? proof.checksum : "");
      }
    }
    const field = value => {
      const cell = String(value ?? "");
      return /[",\r\n]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
    };
    return rows.map(row => row.map(field).join(",")).join("\r\n") + "\r\n";
  }

  return {
    ROWS, equation, groupName, selection, makeRounds, crossesTen, Round, makeQuestions, makeMixedRounds, transferQuestion, rankRaces,
    isTrainingRound, finishTraining, podiumPlaces, rankingsByRow, practiceQuestions, practiceCards, makeReport, roundName, markdown, csv,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = NumberHeroes;

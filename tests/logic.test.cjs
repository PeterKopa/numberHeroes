const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ROWS, Round, makeQuestions, makeMixedRounds, transferQuestion, rankRaces, practiceQuestions, makeReport, markdown, csv,
  podiumPlaces, practiceCards, finishTraining,
} = require("../logic.js");

const questions = [
  { left: 2, right: 3, expected: 6 },
  { left: 2, right: 7, expected: 14 },
  { left: 2, right: 9, expected: 18 },
  { left: 2, right: 5, expected: 10 },
];
const race = (limitSeconds = 30) => new Round({ questions, row: 2, limitSeconds });
const date = "2026-03-05T12:15:00.000Z";
const config = { rows: [2], questionCount: 4, limitSeconds: 30, transfer: false };

test("creates exact, unique and reproducibly shuffled tasks from factors 2–9", () => {
  for (const row of ROWS) {
    for (const count of [4, 5, 6, 7, 8]) {
      for (const random of [() => 0, () => 0.99]) {
        const tasks = makeQuestions(row, count, random);
        const factors = tasks.map(task => task.left === row ? task.right : task.left);
        assert.equal(tasks.length, count);
        assert.equal(new Set(factors).size, count);
        assert.ok(factors.every(factor => ROWS.includes(factor)));
        assert.ok(tasks.every(task => task.row === row && (task.left === row || task.right === row)));
        assert.ok(tasks.every(task => task.expected === task.left * task.right));
        assert.ok(tasks.some(task => task.left === row && task.right !== row));
        assert.ok(tasks.some(task => task.right === row && task.left !== row));
      }
      assert.notDeepEqual(makeQuestions(row, count, () => 0), makeQuestions(row, count, () => 0.99));
    }
  }
  assert.throws(() => makeQuestions(1, 4), RangeError);
  assert.throws(() => makeQuestions(2, 9), RangeError);
});

test("mixes equal numbers of unique tasks per row and switches rows even between rounds", () => {
  for (let size = 2; size <= ROWS.length; size++) {
    const rows = ROWS.slice(-size);
    for (const count of [4, 5, 6, 7, 8]) {
      for (const random of [() => 0, () => 0.99]) {
        const rounds = makeMixedRounds(rows, count, random);
        assert.equal(rounds.length, size);
        assert.ok(rounds.every(round => round.length === count));
        const tasks = rounds.flat();
        assert.ok(tasks.every((task, index) => task.row !== tasks[index - 1]?.row));
        for (const row of rows) {
          const factors = tasks.filter(task => task.row === row).map(task => task.left === row ? task.right : task.left);
          assert.equal(factors.length, count);
          assert.equal(new Set(factors).size, count);
        }
        const compositions = new Set();
        const totals = rows.map(() => 0);
        for (const round of rounds) {
          const roundCounts = rows.map(row => round.filter(task => task.row === row).length);
          assert.ok(Math.max(...roundCounts) - Math.min(...roundCounts) <= 1);
          compositions.add(roundCounts.join(","));
          roundCounts.forEach((value, index) => { totals[index] += value; });
          assert.ok(Math.max(...totals) - Math.min(...totals) <= 1);
        }
        assert.equal(compositions.size, count % size === 0 ? 1 : size,
          `${size} tables, ${count} questions per round`);
      }
    }
  }
  assert.throws(() => makeMixedRounds([2], 4), RangeError);
  assert.throws(() => makeMixedRounds([2, 2], 4), RangeError);
  assert.notDeepEqual(makeMixedRounds([2, 5, 9], 5, () => 0), makeMixedRounds([2, 5, 9], 5, () => 0.99));
});

test("balances tables inside every mixed round instead of only across all rounds", () => {
  let state = 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const rows = [2, 3, 4];
  const rounds = makeMixedRounds(rows, 4, random);
  assert.equal(rounds.length, 3);
  for (const round of rounds) {
    assert.equal(round.length, 4);
    const counts = rows.map(row => round.filter(task => task.row === row).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  }
  const tasks = rounds.flat();
  assert.ok(tasks.every((task, index) => task.row !== tasks[index - 1]?.row));
});

test("starts only on request, rejects the exact deadline and distinguishes open tasks", () => {
  for (const limitSeconds of [10, 30, 120]) {
    const round = race(limitSeconds);
    const budget = limitSeconds * 1000;
    const start = 100_000;
    const end = start + budget;
    round.tick(start);
    assert.equal(round.remaining(start), budget);
    assert.equal(round.submit("6", start), false);
    assert.ok(round.tasks.every(task => task.status === "unseen"));

    round.start(start);
    round.start(start + 3000);
    assert.equal(round.submit("6", end - 1), true);
    assert.equal(round.submit("14", end), false);
    const result = round.summary(end + 20_000);
    assert.equal(result.status, "timeout");
    assert.equal(result.activeMs, budget);
    assert.deepEqual(result.counts, { correct: 1, wrong: 0, shown: 1, unseen: 2 });
    assert.deepEqual(result.tasks.map(task => task.responseMs), [budget - 1, 1, null, null]);
    assert.deepEqual(result.tasks.map(task => task.answer), [6, null, null, null]);
  }
});

test("counts the first valid answer, including zero and wrong answers, then ends on the last answer", () => {
  const round = race();
  round.start(1000);
  assert.equal(round.submit("", 1200), false);
  assert.equal(round.submit("1.5", 1200), false);
  assert.equal(round.submit("9999999999999999", 1200), false);
  assert.equal(round.submit("0", 1200), true);
  assert.equal(round.submit("14", 1400), true);
  assert.equal(round.submit("18", 1600), true);
  assert.equal(round.submit("10", 1800), true);
  assert.equal(round.submit("10", 1800), false);
  assert.equal(round.summary(50_000).activeMs, 800);
  assert.equal(round.status, "complete");
  assert.deepEqual(round.tasks.map(task => task.status), ["wrong", "correct", "correct", "correct"]);
  assert.deepEqual(round.tasks.map(task => task.responseMs), [200, 200, 200, 200]);
});

test("pauses preserve the remaining time and exclude all pause time from answers", () => {
  const round = race();
  round.start(1000);
  round.pause(4000);
  round.pause(7000);
  assert.equal(round.submit("6", 40_000), false);
  assert.equal(round.remaining(40_000), 27_000);
  round.resume(44_000);
  round.resume(50_000);
  assert.equal(round.submit("6", 45_000), true);
  round.pause(46_000);
  round.resume(56_000);
  assert.equal(round.submit("14", 81_000), false);
  const result = round.summary(82_000);
  assert.equal(result.status, "timeout");
  assert.equal(result.activeMs, 30_000);
  assert.equal(result.pausedMs, 50_000);
  assert.deepEqual(result.pauses, [
    { afterActiveMs: 3000, durationMs: 40_000 },
    { afterActiveMs: 5000, durationMs: 10_000 },
  ]);
  assert.deepEqual(result.tasks.map(task => task.responseMs), [4000, 26_000, null, null]);
});

test("aborting before play and during pause preserves each task's state", () => {
  const waiting = race();
  waiting.abort(1000);
  assert.equal(waiting.status, "aborted");
  assert.equal(waiting.summary(1000).counts.unseen, 4);
  assert.equal(waiting.summary(1000).activeMs, 0);
  const paused = race();
  paused.start(500);
  paused.pause(600);
  paused.abort(900);
  paused.abort(1000);
  const result = paused.summary(2000);
  assert.equal(result.status, "aborted");
  assert.equal(result.pausedMs, 300);
  assert.equal(result.activeMs, 100);
  assert.equal(result.tasks[0].responseMs, 100);
  assert.equal(result.tasks[0].status, "shown");
});

test("untimed tasks allow answering even after a long break", () => {
  const question = transferQuestion(0);
  assert.ok(question.left > 10 && question.expected === question.left * question.right);
  const round = new Round({ questions: [question], mode: "transfer" });
  round.start(1000);
  round.tick(300_000);
  assert.equal(round.remaining(300_000), null);
  assert.equal(round.submit(String(question.expected), 300_000), true);
  assert.equal(round.status, "complete");
});

test("sorting uses correct count, active time and ties within equally sized rows", () => {
  const result = (row, correct, activeMs, status = "complete", size = 4) => ({
    row, counts: { correct }, activeMs, status, mode: "race", tasks: Array(size).fill(null),
  });
  const groups = rankRaces([
    result(2, 2, 1000), result(3, 3, 1000), result(4, 3, 900),
    result(5, 3, 900), result(6, 4, 500, "aborted"), result(7, 5, 600, "complete", 5),
    result(8, 2, 30_000, "timeout"),
  ]);
  assert.deepEqual(groups.map(group => group.questionCount), [4, 5]);
  assert.deepEqual(groups[0].rows.map(entry => [entry.rank, entry.row]), [[1, 4], [1, 5], [3, 3], [4, 2], [5, 8]]);
  assert.equal(groups[1].rows[0].rank, 1);
});

test("practice selects wrong and seen unanswered races, deduplicating commutative pairs", () => {
  const first = race();
  first.start(0);
  first.submit("2", 1000);
  first.abort(1400);
  const second = new Round({
    questions: [{ left: 3, right: 2, expected: 6 }], row: 3, limitSeconds: 30,
  });
  second.start(1500);
  second.submit("0", 1800);
  const transfer = new Round({ questions: [transferQuestion(1)], mode: "transfer" });
  transfer.start(2000);
  transfer.submit("0", 2500);
  assert.deepEqual(practiceQuestions([first, second, transfer].map(round => round.summary(3000))), questions.slice(0, 2));
});

test("Markdown, JSON and CSV keep settings, pauses, outcomes and missing values", () => {
  const round = race();
  round.start(1000);
  round.submit("6", 2000);
  round.submit("12", 2300);
  round.pause(2500);
  round.abort(3300);
  const report = makeReport(date, config, [round], 4000);
  assert.deepEqual(report.totals, { correct: 1, wrong: 1, shown: 1, unseen: 1 });
  assert.deepEqual(report.review, questions.slice(1, 3).map(task => ({ ...task, operator: "multiply", group: 2, row: 2 })));

  const md = markdown(report);
  assert.match(md, /2026-03-05T12:15:00\.000Z/);
  assert.match(md, /Größere Aufgaben aus/);
  assert.match(md, /Abgebrochen/);
  assert.match(md, /Pause nach 1500 ms aktiver Zeit: 800 ms/);
  assert.match(md, /\| 2 × 7 \| 14 \| 12 \| Falsch \| 300 \|/);
  assert.match(md, /\| 2 × 9 \| 18 \| — \| Offen \(gezeigt\) \| 200 \|/);
  assert.match(md, /\| 2 × 5 \| 10 \| — \| Offen \(nicht gezeigt\) \| — \|/);

  const json = JSON.parse(JSON.stringify(report));
  assert.deepEqual(json.config, { ...config, mode: "race", operations: ["multiply"], groups: [2], negative: false });
  assert.equal(json.rounds[0].tasks[3].responseMs, null);
  assert.equal(json.rounds[0].tasks[3].answer, null);
  const lines = csv(report).trimEnd().split("\r\n");
  assert.equal(lines.length, 5);
  assert.match(lines[1], /"\[\{""afterActiveMs"":1500,""durationMs"":800\}\]"/);
  assert.match(lines[1], /,2 × 3,6,6,Richtig,1000,nein,multiply,2,nein,multiply,2$/);
  assert.match(lines[3], /,2 × 9,18,,Offen \(gezeigt\),200,ja,multiply,2,nein,multiply,2$/);
  assert.match(lines[4], /,2 × 5,10,,Offen \(nicht gezeigt\),,nein,multiply,2,nein,multiply,2$/);
});

test("mixed reports keep per-row totals, timeouts, practice tasks and row identifiers in export", () => {
  const rows = [5, 9];
  const rounds = makeMixedRounds(rows, 4, () => 0.99).map((questions, index) => new Round({
    questions, mode: "mixed", roundNumber: index + 1, limitSeconds: 10,
  }));
  const [first, second] = rounds;
  first.start(1000);
  first.submit("0", 2000);
  first.tick(11_000);
  second.abort(35_000);
  const report = makeReport(date, { ...config, rows, mode: "mixed", limitSeconds: 10 }, rounds, 36_000);
  const wrongRow = first.tasks[0].row;
  assert.deepEqual(report.ranking, []);
  assert.deepEqual(report.totals, { correct: 0, wrong: 1, shown: 1, unseen: 6 });
  assert.deepEqual(report.rowResults, rows.map(row => ({
    row, correct: 0, wrong: Number(row === wrongRow), shown: Number(row !== wrongRow), unseen: 3, correctResponseMs: null,
  })));
  assert.deepEqual(report.review, first.tasks.slice(0, 2).map(({ left, right, expected, row }) => ({ left, right, expected, row, group: row, operator: "multiply" })));
  assert.equal(report.rounds[1].roundNumber, 2);
  assert.equal(report.rounds[1].status, "aborted");
  assert.equal(report.rounds[0].activeMs, 10_000);
  assert.match(markdown(report), /## Ergebnisse nach Gruppen/);
  assert.match(markdown(report), /## Gemischte Runde 2/);
  assert.match(csv(report), /Aufgaben pro Runde/);
  assert.match(csv(report), new RegExp(`,1,Gemischt,${wrongRow},Zeit abgelaufen,`));
  assert.notEqual(first.tasks[0].left, wrongRow);
});

test("the classic podium groups shared places using the active round time", () => {
  const classic = {
    config: { mode: "race", questionCount: 4 },
    ranking: [{ questionCount: 4, rows: [
      { row: 3, rank: 1, correct: 4, activeMs: 4000 }, { row: 4, rank: 2, correct: 3, activeMs: 2000 },
      { row: 5, rank: 2, correct: 3, activeMs: 2000 }, { row: 6, rank: 4, correct: 3, activeMs: 8000 },
    ] }],
  };
  assert.deepEqual(podiumPlaces(classic).map(place => [place.rank, place.rows.map(row => row.row)]), [
    [1, [3]], [2, [4, 5]],
  ]);
  assert.equal(podiumPlaces(classic)[1].rows[0].activeMs, 2000);
});

test("equal mixed scores are ranked by time spent on correct answers, excluding pauses", () => {
  const rows = [2, 3, 4, 5];
  const times = { 2: 900, 3: 400, 4: 400, 5: 100 };
  const rounds = makeMixedRounds(rows, 4, () => 0.99).map((questions, index) => new Round({
    questions, mode: "mixed", roundNumber: index + 1, limitSeconds: 30,
  }));
  let now = 1000;
  for (const [index, round] of rounds.entries()) {
    round.start(now);
    for (const task of round.tasks) {
      if (index === 0 && task.row === 2) {
        round.pause(now + 100);
        now += 45_000;
        round.resume(now + 100);
      }
      const wrong = index === 3 && task.row === 5;
      now += wrong ? 2000 : times[task.row];
      round.submit(String(wrong ? 0 : task.expected), now);
    }
  }
  const report = makeReport(date, { ...config, mode: "mixed", rows }, rounds, now);
  assert.deepEqual(report.ranking[0].rows.map(e => [e.rank, e.row, e.correct, e.correctResponseMs]), [
    [1, 3, 4, 1600], [1, 4, 4, 1600], [3, 2, 4, 3600], [4, 5, 3, 300],
  ]);
  assert.deepEqual(podiumPlaces(report).map(place => [place.rank, place.rows.map(row => row.row)]), [
    [1, [3, 4]], [3, [2]],
  ]);
  assert.match(markdown(report), /\| 1 \| 3er \| 4 \| 0 \| 0 \| 0 \| 1600 \|/);
  assert.ok(csv(report).split("\r\n").some(line => line.endsWith(",1,1600,2 × 3,6,6,Richtig,400,nein,multiply,2 3 4 5,nein,multiply,3")));
  assert.equal(report.rounds[0].pausedMs, 45_000);
});

test("practice cards keep solved tasks checked when later tasks are wrong or left open", () => {
  const first = race();
  first.start(0);
  first.submit("0", 1000);
  first.submit("0", 2000);
  first.abort(3000);
  let report = makeReport(date, config, [first], 3000);
  assert.deepEqual(practiceCards(report).map(card => card.state), ["retry", "retry", "open"]);

  const practice = new Round({ questions: report.review, mode: "practice" });
  practice.start(4000);
  practice.submit("6", 4100);
  practice.submit("5", 4200);
  practice.abort(4300);
  report = makeReport(date, config, [first, practice], 4300);
  assert.deepEqual(practiceCards(report).map(card => card.state), ["solved", "retry", "open"]);
  assert.equal(report.review.length, 3);
});

test("aborted mixed rounds with correct answers are excluded from the ranking", () => {
  const rows = [3, 7];
  const rounds = makeMixedRounds(rows, 4, () => 0.99).map((questions, index) => new Round({
    questions, mode: "mixed", roundNumber: index + 1, limitSeconds: 30,
  }));
  const [first, second] = rounds;
  first.start(1000);
  first.submit(String(first.tasks[0].expected), 1500);
  first.submit(String(first.tasks[1].expected), 2000);
  first.abort(2500);
  second.abort(30_000);
  const report = makeReport(date, { ...config, rows, mode: "mixed" }, rounds, 30_000);
  assert.equal(report.totals.correct, 2);
  assert.deepEqual(report.ranking, []);
  assert.deepEqual(podiumPlaces(report), []);
});

test("ending training records an unstarted bonus or practice round and aborts remaining rounds", () => {
  const complete = (row, start) => {
    const round = new Round({ questions, row, limitSeconds: 30 });
    round.start(start);
    for (const [index, value] of ["6", "14", "18", "10"].entries()) {
      round.submit(value, start + (index + 1) * 100);
    }
    return round;
  };
  const first = complete(2, 0);
  const second = new Round({ questions, row: 3, limitSeconds: 30 });
  const training = { index: 0, log: [first], rounds: [first, second] };
  const bonus = new Round({ questions: [transferQuestion(0)], mode: "transfer" });
  finishTraining(training, bonus, 5000);
  assert.deepEqual(training.log.map(round => `${round.mode}:${round.status}`), [
    "race:complete", "transfer:aborted", "race:aborted",
  ]);
  assert.equal(training.log[2], second);
  finishTraining(training, bonus, 6000);
  assert.equal(training.log.length, 3);

  const completed = complete(3, 10_000);
  const finished = { index: 1, log: [first, completed], rounds: [first, completed] };
  const practice = new Round({ questions: [{ left: 2, right: 3, expected: 6 }], mode: "practice" });
  finishTraining(finished, practice, 20_000);
  assert.deepEqual(finished.log.map(round => `${round.mode}:${round.status}`), [
    "race:complete", "race:complete", "practice:aborted",
  ]);
  assert.equal(finished.log[1], completed);
});

test("mixed Markdown includes a row column for each task", () => {
  const rows = [3, 7];
  const rounds = makeMixedRounds(rows, 4, () => 0.99).map((questions, index) => new Round({
    questions, mode: "mixed", roundNumber: index + 1, limitSeconds: 30,
  }));
  const [first, second] = rounds;
  first.start(1000);
  first.submit(String(first.tasks[0].expected), 1500);
  first.submit(String(first.tasks[1].expected), 2000);
  first.tick(31_000);
  const transfer = new Round({ questions: [transferQuestion(0)], mode: "transfer" });
  transfer.start(32_000);
  transfer.submit(String(transferQuestion(0).expected), 33_000);
  const practice = new Round({ questions: [{ left: 7, right: 3, expected: 21 }], mode: "practice" });
  const report = makeReport(date, { ...config, rows, mode: "mixed", limitSeconds: 30, transfer: true }, [first, second, transfer, practice], 33_000);
  const md = markdown(report);
  assert.match(md, /\| Rechenart \| Gruppe \| Rechnung \|/);
  assert.match(md, /## Größere Aufgaben/);
  const taskRow = first.tasks[0];
  assert.match(md, new RegExp(`\\| ${taskRow.row}er \\| ${taskRow.left} × ${taskRow.right} \\|`));
  const bonus = transferQuestion(0);
  assert.match(md, new RegExp(`\\| — \\| ${bonus.left} × ${bonus.right} \\| ${bonus.expected} \\|`));
  assert.match(md, /\| — \| 7 × 3 \| 21 \|/);
  assert.doesNotMatch(md, new RegExp(`\\| ${bonus.left}er \\|`));
});

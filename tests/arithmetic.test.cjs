"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ROWS, selection, makeRounds, crossesTen, Round, makeReport, equation, practiceQuestions } = require("../logic.js");
const types = ["multiply", "divide", "add", "subtract"];
function seeded() {
  let state = 42;
  return () => (state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32;
}

test("selection hides unused tables, validates group counts and limits bonuses", () => {
  const choose = (operations, rows, mode) => selection({ operations, rows, mode, transfer: true });
  assert.equal(choose([], ROWS).error, "selectOperation");
  assert.equal(choose(["divide", "add"], []).error, "selectOne");
  assert.equal(choose(types.slice(0, 2), [6], "mixed").error, "selectTwo");
  assert.deepEqual(choose(["add"], ROWS).config.rows, []);
  assert.equal(choose(["divide"], ROWS).config.transfer, false);
  assert.equal(choose(["multiply"], [6]).config.transfer, false);
  assert.equal(choose(types, ROWS).config.transfer, true);
  for (const questionCount of [3, 9, 4.5, "5", NaN]) assert.throws(() => makeRounds({ rows: [2], questionCount }), RangeError);
});

function checkGroup(tasks, group, { operations, questionCount, negative }) {
  const set = tasks.filter(q => q.group === group);
  assert.equal(set.length, questionCount);
  const positives = set.filter(q => q.expected > 0).length;
  assert.ok(negative ? Math.abs(2 * positives - questionCount) <= 1 : positives === questionCount);
  const keys = new Set(), factors = new Set(), patterns = [0, 0, 0, 0];
  const directions = new Map();
  for (const { operator, left, right, expected, row } of set) {
    assert.ok(operations.includes(operator));
    assert.ok(left && right && expected && Number.isInteger(expected));
    assert.ok(negative || (left > 0 && right > 0));
    assert.equal(expected, { add: left + right, subtract: left - right, multiply: left * right, divide: left / right }[operator]);
    const pair = [left, right];
    if (["add", "multiply"].includes(operator)) pair.sort();
    keys.add([operator, ...pair].join());
    if (typeof group === "string") {
      assert.equal(operator, group);
      assert.ok([left, right, expected].every(n => Math.abs(n) <= 100));
      assert.ok(crossesTen(operator, left, right));
    } else {
      assert.equal(row, group);
      patterns[2 * Number(left < 0) + Number(right < 0)]++;
      const a = Math.abs(operator === "divide" ? right : left);
      const b = Math.abs(operator === "divide" ? expected : right);
      assert.ok(a === row || b === row);
      const factor = a === row ? b : a;
      assert.ok(ROWS.includes(factor));
      factors.add(factor);
      if (!directions.has(operator)) directions.set(operator, []);
      directions.get(operator).push(a === b ? null : a === row);
    }
  }
  assert.equal(keys.size, questionCount);
  if (typeof group === "string") return;
  assert.equal(factors.size, questionCount);
  if (negative) assert.ok(Math.max(...patterns) - Math.min(...patterns) <= 1);
  assert.equal(directions.size, operations.filter(op => ["multiply", "divide"].includes(op)).length);
  for (const list of directions.values()) {
    if (directions.size === 2) assert.ok(Math.abs(list.length * 2 - questionCount) <= 1);
    if (list.length === 2) assert.ok(!list.includes(null));
    const start = list.findIndex(value => value !== null);
    list.forEach((value, i) => {
      if (value !== null) assert.equal(value === list[start], (i - start) % 2 === 0);
    });
  }
}

test("all operation subsets, lengths, signs and modes produce balanced, reproducible groups", () => {
  for (let mask = 1; mask < 16; mask++) {
    const operations = types.filter((_, i) => mask & (1 << i));
    const groups = [...(mask & 3 ? ROWS : []), ...operations.filter(op => ["add", "subtract"].includes(op))];
    for (const questionCount of [4, 5, 6, 7, 8]) for (const negative of [true, false]) {
      for (const mode of groups.length > 1 ? ["race", "mixed"] : ["race"]) {
        const config = { operations, questionCount, mode, negative, rows: ROWS };
        for (const random of [() => 0, () => 0.99, seeded()]) {
          const rounds = makeRounds(config, random);
          assert.equal(rounds.length, groups.length);
          const tasks = rounds.flatMap(round => round.tasks);
          if (mode === "race") assert.deepEqual(rounds.map(round => round.row), groups);
          else assert.ok(tasks.every((q, i) => q.group !== tasks[i - 1]?.group));
          for (const group of groups) {
            checkGroup(tasks, group, config);
          }
        }
        assert.deepEqual(makeRounds(config, seeded()), makeRounds(config, seeded()));
      }
    }
  }
});

test("signed tens crossings use the effective operation", () => {
  for (const [op, a, b, c, d] of [["add",7,3,24,5], ["subtract",100,37,48,5],
    ["add",23,-15,27,-15], ["subtract",17,-5,12,-5], ["add",-93,-7,23,-23], ["subtract",-93,7,23,23]]) {
    assert.equal(crossesTen(op, a, b), true);
    assert.equal(crossesTen(op, c, d), false);
  }
});

test("signed input, speech and review preserve division and subtraction", () => {
  const division = { operator: "divide", group: 6, row: 6, left: 42, right: 6, expected: 7 };
  const subtraction = { operator: "subtract", group: "subtract", left: -17, right: 5, expected: -22 };
  const round = new Round({ questions: [division, subtraction], mode: "mixed", limitSeconds: 10 });
  round.start(0);
  for (const bad of ["-", "−", "", "1 2", "--5", "−-5", "1.5", "9007199254740992"]) assert.equal(round.submit(bad, 1), false);
  assert.ok(round.submit("-5", 2));
  round.tick(10000);
  const questions = practiceQuestions([round.summary(10000)]);
  assert.deepEqual(questions, [division, subtraction]);
  assert.equal(equation(division), "42 : 6");
  assert.equal(equation(division, "en", true), "42 divided by 6");
  assert.equal(equation(subtraction, "de", true), "minus 17 minus 5");
  const practice = new Round({ questions, mode: "practice" });
  practice.start(0);
  practice.submit("-0", 1);
  assert.equal(practice.tasks[0].answer, 0);
  practice.submit("−22", 2);
  assert.equal(practice.tasks[1].status, "correct");
});

test("first eligible group wins for swapped factors", () => {
  const a = { group: 6, operator: "multiply", left: 6, right: 7, expected: 42 };
  const b = { ...a, group: 7, left: 7, right: 6 };
  for (const status of ["correct", "wrong"]) {
    const review = practiceQuestions([{ mode: "mixed", tasks: [{ ...a, status }, { ...b, status: "wrong" }] }]);
    assert.deepEqual(review, [status === "correct" ? b : a]);
  }
});

test("groups scoring zero remain visible without a rank", () => {
  for (const mode of ["mixed", "race"]) for (const success of [true, false]) {
    const config = { operations: ["add", "subtract"], mode };
    const rounds = makeRounds(config);
    for (const round of rounds) {
      round.start(0);
      round.tasks.forEach((task, i) => round.submit(success && task.group === "add" ? String(task.expected) : "0", i));
    }
    const report = makeReport("2026", config, rounds, 100);
    assert.equal(report.rowResults.length, 2);
    assert.deepEqual(report.ranking.flatMap(group => group.rows.map(item => item.row)), success ? ["add"] : []);
  }
});

test("mixed rounds spread groups evenly even when there are more groups than slots", () => {
  for (let size = 2; size <= 10; size++) {
    const rows = ROWS.slice(0, size - 2);
    const operations = rows.length ? types : ["add", "subtract"];
    for (const questionCount of [4, 5, 6, 7, 8]) {
      const rounds = makeRounds({ mode: "mixed", rows, operations, questionCount }, () => 0);
      assert.equal(rounds.length, size);
      let previous;
      for (const round of rounds) {
        const counts = new Map([...rows, "add", "subtract"].map(id => [id, 0]));
        for (const task of round.tasks) {
          assert.notEqual(task.group, previous);
          previous = task.group;
          counts.set(previous, counts.get(previous) + 1);
        }
        assert.ok(Math.max(...counts.values()) - Math.min(...counts.values()) <= 1);
      }
    }
  }
});

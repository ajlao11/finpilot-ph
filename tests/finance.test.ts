import { test } from "node:test";
import assert from "node:assert/strict";
import {
  debtPlan,
  accountTotals,
  savingsPlan,
  monthSummary,
} from "../src/domain/finance.ts";
import { parseMoney, dateValid, billDate } from "../src/domain/money.ts";
import type { Account } from "../src/domain/models.ts";
const ub: Account = {
  id: "1",
  name: "Example",
  institution: "Bank",
  type: "credit",
  balance: 2800000,
  limit: 3500000,
  monthlyRate: 300,
  minimumDue: null,
  cutoffDay: 23,
  dueDay: null,
  naffl: true,
};
test("exact centavos parsing", () => {
  assert.equal(parseMoney("123.45"), 12345);
  assert.equal(parseMoney("12abc"), null);
  assert.equal(parseMoney("1.234"), null);
  assert.equal(parseMoney("-1"), null);
});
test("correct debt estimate and final payment", () => {
  const p = debtPlan([ub], 500000);
  assert.equal(p.status, "paid");
  assert.equal(p.rows.length, 7);
  assert.equal(p.interest, 312416);
  assert.equal(p.paid, 3112416);
  assert.equal(p.rows.at(-1)?.payment, 112416);
});
test("insufficient budget rejected", () => {
  assert.equal(debtPlan([ub], 84000).status, "insufficient");
  assert.equal(
    debtPlan([{ ...ub, minimumDue: 600000 }], 500000).status,
    "insufficient",
  );
});
test("minimums reserved before avalanche", () => {
  const p = debtPlan(
    [
      { ...ub, balance: 100000, minimumDue: 10000 },
      { ...ub, id: "2", balance: 100000, monthlyRate: 200, minimumDue: 20000 },
    ],
    50000,
  );
  assert.equal(p.rows[0].allocations["2"], 20000);
  assert.equal(p.rows[0].allocations["1"], 30000);
});
test("available credit never counts as liquid money", () => {
  assert.deepEqual(accountTotals([ub]), {
    limit: 3500000,
    debt: 2800000,
    liquid: 0,
    available: 700000,
    utilization: 80,
  });
});
test("savings estimate, final deposit capped", () => {
  const p = savingsPlan({
    id: "1",
    name: "goal",
    target: 100000,
    saved: 0,
    monthlyContribution: 30000,
    annualNetRate: 0,
  });
  assert.equal(p.months, 4);
  assert.equal(p.contributions, 100000);
});
test("monthly bills and expenses", () => {
  let p = monthSummary(
    [
      {
        id: "1",
        name: "bill",
        category: "Utilities",
        amount: 5000,
        dueDay: 31,
        startMonth: "2026-01",
        paidMonths: ["2026-02"],
      },
    ],
    [
      {
        id: "2",
        name: "buy",
        category: "Dining",
        amount: 1000,
        date: "2026-02-03",
      },
    ],
    "2026-02",
  );
  assert.equal(p.total, 6000);
  assert.equal(p.unpaid, 0);
  assert.equal(billDate("2026-02", 31), "2026-02-28");
  assert.equal(dateValid("2026-02-29"), false);
});

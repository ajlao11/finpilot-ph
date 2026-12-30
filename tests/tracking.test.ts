import test from "node:test";
import assert from "node:assert/strict";
import { annualInterest, recordPayment, monthSummary } from "../src/domain/finance.ts";
import { billDate } from "../src/domain/money.ts";

test("gross interest and rounded tax use centavos", () => {
  assert.deepEqual(annualInterest(100000, 450, 2000), { gross: 4500, net: 3600 });
  assert.deepEqual(annualInterest(50, 100, 10000), { gross: 1, net: 0 });
});
test("payments reduce debt once and preserve history", () => {
  const card = { type: "credit", balance: 200 };
  const paid = recordPayment(card, "2026-12-01", 150);
  assert.equal(paid.balance, 50);
  assert.equal(paid.payments.length, 1);
  assert.throws(() => recordPayment(paid, "2026-12-01", 51));
  assert.equal(card.balance, 200);
});
test("paid one-off bill does not repeat", () => {
  const bill = { startMonth: "2026-01", amount: 120, monthly: false, paidMonths: ["2026-01"], category: "Travel" };
  assert.equal(monthSummary([bill], [], "2026-01").total, 120);
  assert.equal(monthSummary([bill], [], "2026-02").planned, 0);
  assert.equal(billDate("2026-02", 31), "2026-02-28");
});
test("transfers are excluded from spending", () => {
  const transfer = { date: "2026-12-01", category: "Other", amount: 500, kind: "transfer" };
  assert.equal(monthSummary([], [transfer], "2026-12").total, 0);
});

import { forecast } from "../src/domain/calendar.ts";
test("income is separate from spending and transfers", () => {
  const item = { date:"2028-02-29", amount:150, category:"Other" };
  const summary = monthSummary([], [item,{...item,kind:"income"},{...item,kind:"transfer"}],"2028-02");
  assert.equal(summary.income,150);
  assert.equal(summary.total,150);
});
test("forecast excludes paid bills and flags unknown minimums", () => {
  assert.deepEqual(forecast(500, [
    {category:"bill",status:"paid",amount:300},{category:"payment",amount:null},
    {category:"income",amount:200},{category:"saving",amount:50},{category:"bill",amount:100}
  ]), {income:200,payments:100,savings:50,unknown:1,remaining:550});
});

import { debtPlan } from "../src/domain/finance.ts";
test("custom order respects minimums and adds the lump sum only once",()=>{
  const cards=["a","b"].map(id=>({id,type:"credit",balance:300,monthlyRate:0,minimumDue:20}));
  const plan=debtPlan(cards,100,"avalanche",600,50,["b","a"]);
  assert.deepEqual(plan.rows[0].allocations,{a:20,b:130});
  assert.equal(plan.rows[1].payment,100);
  assert.equal(plan.paid,600);
});

import { requiredContribution } from "../src/domain/finance.ts";
test("target deposits round up across year boundaries",()=>{
  const g={targetDate:"2028-02-29",target:101,saved:10};
  assert.equal(requiredContribution(g,"2027-12"),46);
  assert.equal(requiredContribution(g,"2028-02"),null);
});

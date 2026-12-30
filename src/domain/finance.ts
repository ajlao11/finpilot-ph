import type { Account, Bill, Expense, Goal } from "./models.ts";
import { shiftMonth, billDate, currentMonth } from "./money.ts";

export function accountTotals(accounts: Account[]) {
  const credit = accounts.filter((a) => a.type === "credit");
  const limit = credit.reduce((s, a) => s + a.limit, 0);
  const debt = credit.reduce((s, a) => s + a.balance, 0);
  const liquid = accounts
    .filter((a) => a.type !== "credit")
    .reduce((s, a) => s + a.balance, 0);
  return {
    limit,
    debt,
    liquid,
    available: limit - debt,
    utilization: limit > 0 ? (debt / limit) * 100 : null,
  };
}
export type DebtRow = {
  month: number;
  interest: number;
  payment: number;
  remaining: number;
  allocations: Record<string, number>;
};
export type DebtPlan = {
  status: "paid" | "insufficient" | "horizon";
  rows: DebtRow[];
  interest: number;
  paid: number;
  remaining: number;
  unknownMinimum: string[];
};
/** Monthly estimate, not an issuer statement calculation. Reserve specified minimums, then avalanche or snowball. */
export function debtPlan(
  accounts: Account[],
  budget: number,
  method: "avalanche" | "snowball" = "avalanche",
  horizon = 600,
  firstExtra = 0,
  priority: string[] = [],
): DebtPlan {
  const debts = accounts
    .filter((a) => a.type === "credit" && a.balance > 0)
    .map((a) => ({ ...a }));
  const unknownMinimum = debts
    .filter((a) => a.minimumDue === null)
    .map((a) => a.name);
  const rows: DebtRow[] = [];
  let interest = 0,
    paid = 0;
  const remaining = () => debts.reduce((s, a) => s + a.balance, 0);
  const result = (status: DebtPlan["status"]): DebtPlan => ({
    status,
    rows,
    interest,
    paid,
    remaining: remaining(),
    unknownMinimum,
  });
  if (!remaining()) return result("paid");
  if (!Number.isSafeInteger(budget) || budget < 0 || firstExtra < 0 || !Number.isSafeInteger(budget+firstExtra))
    return result("insufficient");
  for (let month = 1; month <= horizon; month++) {
    const active = debts.filter((a) => a.balance > 0);
    const fees = active.map((a) =>
      roundedRate(a.balance, a.monthlyRate),
    );
    const monthInterest = fees.reduce((s, n) => s + n, 0);
    const minimum = active.reduce(
      (s, a, i) => s + Math.min(a.balance + fees[i], a.minimumDue ?? 0),
      0,
    );
    const available = budget + (month===1 ? firstExtra : 0);
    if (available < minimum || (available <= monthInterest && remaining() > 0))
      return result("insufficient");
    active.forEach((a, i) => (a.balance += fees[i]));
    let left = available;
    const allocations: Record<string, number> = {};
    for (const a of active) {
      const p = Math.min(a.balance, a.minimumDue ?? 0);
      a.balance -= p;
      left -= p;
      allocations[a.id] = p;
    }
    active.sort((a, b) =>
      priority.length ? priority.indexOf(a.id) - priority.indexOf(b.id) : method === "avalanche"
        ? b.monthlyRate - a.monthlyRate || a.balance - b.balance
        : a.balance - b.balance || b.monthlyRate - a.monthlyRate,
    );
    for (const a of active) {
      const p = Math.min(left, a.balance);
      a.balance -= p;
      left -= p;
      allocations[a.id] += p;
    }
    const payment = available - left;
    paid += payment;
    interest += monthInterest;
    rows.push({
      month,
      interest: monthInterest,
      payment,
      remaining: remaining(),
      allocations,
    });
    if (!remaining()) return result("paid");
  }
  return result("horizon");
}
/** Equal end-of-month deposits through the target month, excluding interest. */
export function requiredContribution(goal: Goal, month = currentMonth()) {
  if (!goal.targetDate) return null;
  const [y,m] = month.split("-").map(Number);
  const [ty,tm] = goal.targetDate.split("-").map(Number);
  const periods = (ty-y)*12+tm-m;
  if (goal.saved>=goal.target) return 0;
  return periods>0 ? Math.ceil((goal.target-goal.saved)/periods) : null;
}

export function savingsPlan(goal: Goal, horizon = 600) {
  let balance = goal.saved,
    interest = 0,
    contributions = 0,
    months = 0;
  if (balance >= goal.target)
    return { months, balance, interest, contributions, reached: true };
  for (; months < horizon && balance < goal.target; months++) {
    const earned = roundedRate(balance, goal.annualNetRate, 120000);
    balance += earned;
    interest += earned;
    const deposit = Math.min(
      goal.monthlyContribution,
      Math.max(0, goal.target - balance),
    );
    balance += deposit;
    contributions += deposit;
    if (earned === 0 && deposit === 0) break;
  }
  return {
    months,
    balance,
    interest,
    contributions,
    reached: balance >= goal.target,
  };
}
export function monthSummary(
  bills: Bill[],
  expenses: Expense[],
  month: string,
) {
  const active = bills.filter((b) => b.startMonth === month || (b.monthly !== false && b.startMonth < month));
  const paid = active
    .filter((b) => b.paidMonths.includes(month))
    .reduce((s, b) => s + b.amount, 0);
  const planned = active.reduce((s, b) => s + b.amount, 0);
  const actual = expenses.filter((e) => (e.kind ?? "expense") === "expense" && e.date.startsWith(month + "-"));
  const other = actual.reduce((s, e) => s + e.amount, 0);
  const byCategory: Record<string, number> = Object.create(null);
  for (const b of active.filter((b) => b.paidMonths.includes(month)))
    byCategory[b.category] = (byCategory[b.category] ?? 0) + b.amount;
  for (const e of actual)
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
  return {
    income: expenses.filter(e => e.kind === "income" && e.date.startsWith(month + "-")).reduce((s,e) => s + e.amount, 0),
    planned,
    paid,
    unpaid: planned - paid,
    other,
    total: paid + other,
    byCategory,
  };
}
export function upcomingStatements(
  accounts: Account[],
  month = currentMonth(),
) {
  return accounts
    .filter((a) => a.type === "credit")
    .map((a) => ({
      id: a.id,
      name: a.name,
      cutoff: a.cutoffDay ? billDate(month, a.cutoffDay) : null,
      nextCutoff: a.cutoffDay
        ? billDate(shiftMonth(month, 1), a.cutoffDay)
        : null,
      // Due-day is a reminder, not an assertion of the issuer's current statement deadline.
      dueDay: a.dueDay,
    }));
}

/** Split whole units before multiplication to avoid unsafe products at high balances. */
function roundedRate(amount: number, bps: number, divisor = 10000) {
  return Math.floor(amount / divisor) * bps + Math.round((amount % divisor) * bps / divisor);
}
export function annualInterest(balance: number, rate: number, tax: number) {
  const gross = roundedRate(balance, rate);
  return { gross, net: gross - roundedRate(gross, tax) };
}

export function recordPayment(card: Account, date: string, amount: number): Account {
  if (card.type !== "credit" || !Number.isSafeInteger(amount) || amount <= 0 || amount > card.balance)
    throw Error("Invalid payment");
  return { ...card, balance: card.balance - amount, payments: [...(card.payments ?? []), { date, amount }] };
}

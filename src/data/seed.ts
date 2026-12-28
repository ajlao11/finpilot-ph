import type { FinanceState } from "../domain/models";
import { currentMonth } from "../domain/money";
export const emptyState = (): FinanceState => ({
  version: 1,
  demo: false,
  accounts: [],
  goals: [],
  bills: [],
  expenses: [],
  settings: { monthlyDebtBudget: 500000, monthlyIncome: 0, theme: "system" },
});
export const demoState = (): FinanceState => ({
  ...emptyState(),
  demo: true,
  accounts: [
    {
      id: "ub-demo",
      name: "Rewards Platinum",
      institution: "UnionBank",
      type: "credit",
      balance: 2800000,
      limit: 3500000,
      monthlyRate: 300,
      minimumDue: null,
      cutoffDay: 23,
      dueDay: null,
      naffl: true,
    },
    {
      id: "rcbc-demo",
      name: "Flex Visa",
      institution: "RCBC",
      type: "credit",
      balance: 0,
      limit: 1800000,
      monthlyRate: 300,
      minimumDue: null,
      cutoffDay: 5,
      dueDay: null,
      naffl: true,
    },
  ],
  goals: [
    {
      id: "emergency-demo",
      name: "Emergency fund (example)",
      target: 10000000,
      saved: 0,
      monthlyContribution: 500000,
      annualNetRate: 0,
    },
  ],
  bills: [
    {
      id: "internet-demo",
      name: "Internet (example)",
      category: "Utilities",
      amount: 150000,
      dueDay: 12,
      startMonth: currentMonth(),
      paidMonths: [],
    },
    {
      id: "electric-demo",
      name: "Electricity (example)",
      category: "Utilities",
      amount: 250000,
      dueDay: 15,
      startMonth: currentMonth(),
      paidMonths: [],
    },
  ],
});

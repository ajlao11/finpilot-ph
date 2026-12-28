export type AccountType = "credit" | "debit" | "bank" | "wallet" | "cash";
/** All monetary values are PHP centavos. Rate fields are basis points. */
export type Account = {
  id: string;
  name: string;
  institution: string;
  type: AccountType;
  balance: number;
  limit: number;
  monthlyRate: number;
  minimumDue: number | null;
  cutoffDay: number | null;
  dueDay: number | null;
  naffl: boolean;
};
export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  monthlyContribution: number;
  annualNetRate: number;
};
export type Bill = {
  id: string;
  name: string;
  category: string;
  amount: number;
  dueDay: number;
  startMonth: string;
  paidMonths: string[];
};
export type Expense = {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
};
export type Settings = {
  monthlyDebtBudget: number;
  monthlyIncome: number;
  theme: "system" | "light" | "dark";
};
export type FinanceState = {
  version: 1;
  demo: boolean;
  accounts: Account[];
  goals: Goal[];
  bills: Bill[];
  expenses: Expense[];
  settings: Settings;
};
export const categories = [
  "Groceries",
  "Dining",
  "Transport",
  "Utilities",
  "Housing",
  "Shopping",
  "Health",
  "Travel",
  "Other",
];

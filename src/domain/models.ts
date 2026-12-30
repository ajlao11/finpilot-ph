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
  annualFee?: number | null;
  points?: number;
  annualRate?: number;
  taxRate?: number;
  payments?: { date: string; amount: number }[];
  lastFour?: string | null;
  network?: string | null;
  statementBalance?: number | null;
  archived?: boolean;
  naffl: boolean;
};
export type Goal = {
  id: string;
  name: string;
  contributionStart?: string | null;
  contributions?: {date:string;amount:number}[] | null;
  targetDate?: string | null;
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
  monthly?: boolean;
  startMonth: string;
  paidMonths: string[];
};
export type Expense = {
  accountId?: string | null;
  destinationId?: string | null;
  kind?: "expense" | "income" | "transfer";
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
};
export type Settings = {
  monthlyDebtBudget: number;
  monthlyIncome: number;
  displayName?: string;
  favorites?: string[];
  reminderDays?: number;
  strategy?: "snowball" | "avalanche";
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
  "Rent", "Internet", "Entertainment", "Insurance", "Debt payments", "Salary", "Subscription",
  "Other",
];

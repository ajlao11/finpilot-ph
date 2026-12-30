export type Occurrence = {
  id: string; name: string; date: string; category: string; status: string;
  amount: number | null; source: "goals" | "accounts" | "events" | "bills";
};

export function forecast(cash: number, events: Occurrence[]) {
  let income = 0, payments = 0, savings = 0, unknown = 0;
  for (const e of events) {
    if (e.status === "paid" || ["cutoff","custom"].includes(e.category)) continue;
    if (e.amount === null) { unknown++; continue; }
    if (e.category === "income") income += e.amount;
    else if (e.category === "saving") savings += e.amount;
    else payments += e.amount;
  }
  return { income, payments, savings, unknown, remaining: cash + income - payments - savings };
}

import type { Client } from "./client.ts";
import type { Account, Bill, FinanceState, Goal, Expense, Settings } from "../domain/models.ts";
type Kind = "accounts" | "bills" | "goals" | "expenses";
type Item = Account | Bill | Goal | Expense;
type Row<T> = { id: string; version: number; data: T };
type BillDto = Omit<Bill, "startMonth"> & { start: string; monthly: boolean };
const kinds: Kind[] = ["accounts", "bills", "goals", "expenses"];

export function repository(client: Client) {
  const versions = new Map<string, number>();
  async function rows<T>(kind: string) {
    const result: Row<T>[] = [];
    while (true) {
      const page = await client.api<Row<T>[]>("v1/" + kind + "?limit=200&offset=" + result.length);
      for (const row of page) versions.set(kind + "/" + row.id, row.version);
      result.push(...page);
      if (page.length < 200) return result;
    }
  }

  async function load(): Promise<FinanceState> {
    const [accounts, bills, goals, expenses, settings] = await Promise.all([
      rows<Account>("accounts"), rows<BillDto>("bills"), rows<Goal>("goals"),
      rows<Expense>("expenses"), client.api<Row<Settings>>("v1/settings"),
    ]);
    if (!Number.isSafeInteger(settings?.version) || settings.version < 1 ||
        !Number.isSafeInteger(settings.data?.monthlyIncome) ||
        !Number.isSafeInteger(settings.data?.monthlyDebtBudget) ||
        !["system", "light", "dark"].includes(settings.data?.theme))
      throw new Error("Invalid settings response");
    versions.set("settings", settings.version);
    return {
      version: 1, demo: false,
      accounts: accounts.filter(row => !row.data.archived).map(({ id, data }) => ({
        ...data, id, institution: data.institution ?? data.name, limit: data.limit ?? 0,
        monthlyRate: data.monthlyRate ?? 0, payments: data.payments ?? [],
      })),
      bills: bills.map(({ id, data: { start, monthly, ...data } }) => ({
        ...data, id, monthly, startMonth: start.slice(0, 7), dueDay: data.dueDay ?? Number(start.slice(8)),
      })),
      goals: goals.map(({ id, data }) => ({ ...data, id })),
      expenses: expenses.map(({ id, data }) => ({ ...data, id })),
      settings: settings.data,
    };
  }

  function encode(item: Item) {
    const { id, ...data } = item;
    if ("startMonth" in data) {
      const { startMonth, ...bill } = data;
      return { ...bill, start: startMonth + "-01", monthly: bill.monthly ?? true };
    }
    if ("type" in data && data.type !== "credit")
      return { ...data, limit: null, monthlyRate: null };
    return data;
  }

  // Screen actions change a single record. Never send a whole workspace or replay a failed write.
  async function save(before: FinanceState, after: FinanceState) {
    const changes: { path: string; method: string; body?: unknown }[] = [];
    for (const kind of kinds) {
      if (before[kind] === after[kind]) continue;
      const prior = new Map<string, Item>(before[kind].map(x => [x.id, x] as const));
      for (const item of after[kind]) {
        const old = prior.get(item.id);
        prior.delete(item.id);
        if (old === item) continue;
        if (!old && "accountId" in item && item.accountId) {
          changes.push({path:"postings",method:"POST",body:{
            entry:encode(item), version:versions.get("accounts/"+item.accountId),
            destinationVersion:item.destinationId ? versions.get("accounts/"+item.destinationId) : null
          }});
          continue;
        }
        changes.push({ path: old ? kind + "/" + item.id : kind,
          method: old ? "PUT" : "POST", body: encode(item) });
      }
      for (const id of prior.keys()) changes.push({ path: kind + "/" + id, method: "DELETE" });
    }
    if (before.settings !== after.settings) {
      changes.push({ path: "settings", method: "PUT", body: after.settings });
    }
    if (!changes.length) return;
    if (changes.length !== 1) throw Error("Expected a single edit");
    const { path, method, body } = changes[0];
    const suffix = method === "POST" ? "" : "?version=" + versions.get(path);
    await client.api("v1/" + path + suffix, method, body);
  }
  return { load, save };
}

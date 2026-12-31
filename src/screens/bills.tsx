import { HelpButton } from "../ui/help";
import { useState } from "react";
import { useFinance } from "../data/store";
import { categories, type Bill, type Expense } from "../domain/models";
import {
  billDate,
  currentMonth,
  dateValid,
  id,
  localDate,
  money,
  moneyInput,
  parseMoney,
  shiftMonth,
} from "../domain/money";
import { monthSummary } from "../domain/finance";
import {
  Button,
  Choices,
  Copy,
  ErrorText,
  Field,
  Grid,
  Heading,
  Label,
  Metric,
  Page,
  Panel,
  Progress,
  Row,
} from "../ui/components";
const initial = {
  name: "",
  amount: "",
  category: "Utilities",
  day: "15",
  date: localDate(),
};
export default function Bills() {
  const { data, update } = useFinance();
  const [month, setMonth] = useState(currentMonth),
    [mode, setMode] = useState<"bill" | "expense" | null>(null),
    [editing, setEditing] = useState<string | null>(null),
    [form, setForm] = useState(initial),
    [error, setError] = useState(""),
    [remove, setRemove] = useState<string | null>(null);
  const [transaction, setTransaction] = useState<"expense" | "income" | "transfer">("expense");
  const [frequency,setFrequency] = useState("Monthly");
  const [source,setSource] = useState("");
  const [destination,setDestination] = useState("");
  const [search,setSearch] = useState("");
  const [sort,setSort] = useState("Newest");
  const [count,setCount] = useState(20);
  const transactions = data.expenses.filter(e=>e.date.startsWith(month+"-") &&
    [e.name,e.category,e.kind].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>sort==="Largest"?b.amount-a.amount:b.date.localeCompare(a.date));
  const sums = monthSummary(data.bills, data.expenses, month);
  function edit(kind: "bill" | "expense", item?: Bill | Expense) {
    setTransaction(item && "date" in item ? item.kind ?? "expense" : "expense");
    setFrequency(item && "dueDay" in item && item.monthly===false?"Once":"Monthly");
    setSource(""); setDestination("");
    setMode(kind);
    setEditing(item?.id ?? null);
    setError("");
    setForm(
      item
        ? {
            name: item.name,
            amount: moneyInput(item.amount),
            category: item.category,
            day: "dueDay" in item ? String(item.dueDay) : "15",
            date: "date" in item ? item.date : localDate(),
          }
        : {
            ...initial,
            category: kind === "bill" ? "Utilities" : "Other",
            date: month === currentMonth() ? localDate() : month + "-01",
          },
    );
  }
  function save() {
    const amount = parseMoney(form.amount),
      day = Number(form.day);
    if (
      !form.category.trim() || !form.name.trim() ||
      amount === null ||
      amount <= 0 ||
      (mode === "bill" && (!Number.isInteger(day) || day < 1 || day > 31)) ||
      (mode === "expense" && !dateValid(form.date))
    ) {
      setError("Enter a name, positive amount and valid due day or date.");
      return;
    }
    if (mode === "bill") {
      update((s) => {
        const previous = s.bills.find((b) => b.id === editing);
        const b: Bill = {
          id: previous?.id ?? id(),
          name: form.name.trim(),
          amount,
          category: form.category,
          dueDay: day,
          monthly: frequency==="Monthly",
          startMonth: previous?.startMonth ?? month,
          paidMonths: previous?.paidMonths ?? [],
        };
        return {
          ...s,
          bills: previous
            ? s.bills.map((x) => (x.id === b.id ? b : x))
            : [...s.bills, b],
        };
      });
    } else {
      if(source && (form.date>localDate() || (transaction==="transfer" && (!destination || source===destination))))
        return setError("Use a posted date and select distinct accounts for transfers.");
      const e: Expense = {
        accountId:source || null, destinationId:source && transaction==="transfer" ? destination : null,
        id: editing ?? id(),
        name: form.name.trim(),
        amount,
        category: form.category,
        date: form.date,
        kind: transaction,
      };
      update((s) => ({
        ...s,
        expenses: editing
          ? s.expenses.map((x) => (x.id === editing ? e : x))
          : [...s.expenses, e],
      }));
      setMonth(e.date.slice(0, 7));
    }
    setMode(null);
  }
  return (
    <Page
      title="Bills & spending"
      subtitle="Plan recurring bills, mark what is paid, and track additional expenses by month."
    >
      <Row>
        <Button
          title="‹ Previous"
          variant="secondary"
          onPress={() => setMonth((m) => shiftMonth(m, -1))}
        />
        <Heading>{month}</Heading>
        <Button
          title="Next ›"
          variant="secondary"
          onPress={() => setMonth((m) => shiftMonth(m, 1))}
        />
      </Row>
      <Grid>
        <Metric label="Planned recurring bills" value={money(sums.planned)} />
        <Metric label="Bills still unpaid" value={money(sums.unpaid)} />
        <Metric
          label="Recorded spending"
          value={money(sums.total)}
          detail="Paid bills + additional expenses"
        />
        {data.settings.monthlyIncome > 0 && (
          <Metric
            label="Income less planned bills & other spending"
            value={money(
              data.settings.monthlyIncome - sums.planned - sums.other,
            )}
            detail="Before debt repayments, savings and untracked expenses"
          />
        )}
      </Grid>
      <Row>
        <Button title="+ Recurring bill" onPress={() => edit("bill")} />
        <Button title="+ Income, expense or transfer" onPress={() => edit("expense")} />
      </Row>
      {mode && (
        <Panel>
          <Heading>
            {editing ? "Edit" : "Add"}{" "}
            {mode === "bill" ? "recurring bill" : "transaction"}
          </Heading>
          <Grid>
            <Field
              label="Description"
              value={form.name}
              onChangeText={(v) => setForm((s) => ({ ...s, name: v }))}
            />
            <Field
              label="Amount (₱)"
              value={form.amount}
              onChangeText={(v) => setForm((s) => ({ ...s, amount: v }))}
              keyboardType="decimal-pad"
            />
            {mode === "bill" ? (
              <Field
                label="Monthly due day"
                value={form.day}
                onChangeText={(v) => setForm((s) => ({ ...s, day: v }))}
                keyboardType="number-pad"
              />
            ) : (
              <Field
                label="Date (YYYY-MM-DD)"
                value={form.date}
                onChangeText={(v) => setForm((s) => ({ ...s, date: v }))}
              />
            )}
          </Grid>
          {mode==="bill" && !editing && <Choices values={["Monthly","Once"]} value={frequency} onChange={setFrequency}/>}
          {mode === "expense" && <>
            <Choices values={["expense", "income", "transfer"] as const} value={transaction} onChange={kind=>{setTransaction(kind);setSource("");setDestination("");}} />
            {!editing && <>
              <Label>Update a balance or log only</Label>
              <Button title="Log only" variant={source?"secondary":"primary"} onPress={()=>setSource("")}/>
              {data.accounts.filter(a=>transaction==="expense"||a.type!=="credit").map(a=>
                <Button key={a.id} title={a.name+" ("+money(a.balance)+")"} variant={source===a.id?"primary":"secondary"} onPress={()=>{setSource(a.id);setDestination("");}}/>)}
              {source && transaction==="transfer" && <>
                <Label>Transfer to</Label>
                {data.accounts.filter(a=>a.type!=="credit" && a.id!==source).map(a=>
                  <Button key={a.id} title={a.name} variant={destination===a.id?"primary":"secondary"} onPress={()=>setDestination(a.id)}/>)}
              </>}
            </>}
            <Copy>{source?"Saving updates tracked balances. Posted entries are permanent.":"Log only leaves balances unchanged."} Transfers never count as income or spending.</Copy>
          </>}
          <Field label="Category or custom label" value={form.category} onChangeText={category=>setForm({...form,category})}/>
          <Choices
            values={categories}
            value={form.category}
            onChange={(v) => setForm((s) => ({ ...s, category: v }))}
          />
          <HelpButton topic={mode==="bill"?"bills":"entries"} label="Help before saving"/>
          <ErrorText error={error} />
          <Row>
            <Button title="Save" onPress={save} />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setMode(null)}
            />
          </Row>
        </Panel>
      )}
      <Panel>
        <Heading>Recurring bills</Heading>
        <Copy>
          Toggle paid for the selected month. Do not record the same bill again
          as an expense. Edits to recurring amounts affect historical summaries
          in this MVP.
        </Copy>
        {data.bills
          .filter((b) => b.startMonth === month || (b.monthly !== false && b.startMonth < month))
          .map((b) => (
            <Panel key={b.id}>
              <Row>
                <Heading>{b.name}</Heading>
                <Label>{money(b.amount)}</Label>
              </Row>
              <Copy>
                {b.category} · Due {billDate(month, b.dueDay)} · {b.paidMonths.includes(month) ? "Paid" :
                  billDate(month, b.dueDay) < localDate() ? "Overdue" : billDate(month, b.dueDay) === localDate() ? "Due today" : "Upcoming"}
              </Copy>
              <Copy>Paid months {b.paidMonths.slice().sort().join(", ") || "none"}
              </Copy>
              <Row>
                <Button
                  title={
                    b.paidMonths.includes(month) ? "✓ Paid — undo" : "Mark paid"
                  }
                  variant={
                    b.paidMonths.includes(month) ? "secondary" : "primary"
                  }
                  onPress={() =>
                    update((s) => ({
                      ...s,
                      bills: s.bills.map((x) =>
                        x.id === b.id
                          ? {
                              ...x,
                              paidMonths: x.paidMonths.includes(month)
                                ? x.paidMonths.filter((m) => m !== month)
                                : [...x.paidMonths, month],
                            }
                          : x,
                      ),
                    }))
                  }
                />
                <Button
                  title="Edit"
                  variant="secondary"
                  onPress={() => edit("bill", b)}
                />
                <Button
                  title={remove === b.id ? "Confirm delete" : "Delete"}
                  variant="danger"
                  onPress={() => {
                    if (remove !== b.id) {
                      setRemove(b.id);
                      return;
                    }
                    update((s) => ({
                      ...s,
                      bills: s.bills.filter((x) => x.id !== b.id),
                    }));
                    setRemove(null);
                    if (editing === b.id) setMode(null);
                  }}
                />
              </Row>
            </Panel>
          ))}
        {!data.bills.some((b) => b.startMonth <= month) && (
          <Copy>No recurring bills for this month.</Copy>
        )}
      </Panel>
      <Panel>
        <Heading>Transactions</Heading>
        <Field label="Search this month" value={search} onChangeText={setSearch}/>
        <Choices values={["Newest","Largest"]} value={sort} onChange={setSort}/>
        {transactions.slice(0,count)
          .map((e) => (
            <Panel key={e.id}>
              <Row>
                <Label>{e.name}</Label>
                <Heading>{money(e.amount)}</Heading>
              </Row>
              <Copy>
                {e.kind ?? "expense"} / {e.category} · {e.date}
              </Copy>
              {e.accountId ? <Copy>Posted to {data.accounts.find(a=>a.id===e.accountId)?.name ?? "archived account"}
                {e.destinationId?" to "+(data.accounts.find(a=>a.id===e.destinationId)?.name ?? "archived account"):""}</Copy> : <Row>
                <Button
                  title="Edit"
                  variant="secondary"
                  onPress={() => edit("expense", e)}
                />
                <Button
                  title={remove === e.id ? "Confirm delete" : "Delete"}
                  variant="danger"
                  onPress={() => {
                    if (remove !== e.id) {
                      setRemove(e.id);
                      return;
                    }
                    update((s) => ({
                      ...s,
                      expenses: s.expenses.filter((x) => x.id !== e.id),
                    }));
                    setRemove(null);
                    if (editing === e.id) setMode(null);
                  }}
                />
              </Row>}
            </Panel>
          ))}
        {count<transactions.length && <Button title="Load more" onPress={()=>setCount(count+20)}/>}
        {!transactions.length && (
          <Copy>No transactions for this month.</Copy>
        )}
      </Panel>
      <Panel>
        <Heading>Spending by category</Heading>
        {Object.entries(sums.byCategory)
          .sort((a, b) => b[1] - a[1])
          .map(([category, amount]) => (
            <Panel key={category}>
              <Row>
                <Label>{category}</Label>
                <Label>{money(amount)}</Label>
              </Row>
              <Progress value={sums.total ? (amount / sums.total) * 100 : 0} />
            </Panel>
          ))}
        {sums.total === 0 && (
          <Copy>
            Spending appears after recording expenses or marking bills paid.
          </Copy>
        )}
        <Copy>
          Marking bills paid leaves balances unchanged. Avoid logging a paid bill twice.
        </Copy>
      </Panel>
    </Page>
  );
}

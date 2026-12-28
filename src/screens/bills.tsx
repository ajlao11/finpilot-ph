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
  const sums = monthSummary(data.bills, data.expenses, month);
  function edit(kind: "bill" | "expense", item?: Bill | Expense) {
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
      !form.name.trim() ||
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
      const e: Expense = {
        id: editing ?? id(),
        name: form.name.trim(),
        amount,
        category: form.category,
        date: form.date,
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
        <Button title="+ Expense" onPress={() => edit("expense")} />
      </Row>
      {mode && (
        <Panel>
          <Heading>
            {editing ? "Edit" : "Add"}{" "}
            {mode === "bill" ? "recurring bill" : "expense"}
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
          <Label>Category</Label>
          <Choices
            values={categories}
            value={form.category}
            onChange={(v) => setForm((s) => ({ ...s, category: v }))}
          />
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
          .filter((b) => b.startMonth <= month)
          .map((b) => (
            <Panel key={b.id}>
              <Row>
                <Heading>{b.name}</Heading>
                <Label>{money(b.amount)}</Label>
              </Row>
              <Copy>
                {b.category} · Due {billDate(month, b.dueDay)}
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
        <Heading>Additional expenses</Heading>
        {data.expenses
          .filter((e) => e.date.startsWith(month + "-"))
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((e) => (
            <Panel key={e.id}>
              <Row>
                <Label>{e.name}</Label>
                <Heading>{money(e.amount)}</Heading>
              </Row>
              <Copy>
                {e.category} · {e.date}
              </Copy>
              <Row>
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
              </Row>
            </Panel>
          ))}
        {!data.expenses.some((e) => e.date.startsWith(month + "-")) && (
          <Copy>No additional expenses for this month.</Copy>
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
          This is a manual spending log. Marking a bill paid or adding expenses
          does not change your tracked bank/card balances.
        </Copy>
      </Panel>
    </Page>
  );
}

import { HelpButton } from "../ui/help";
import { useState } from "react";
import type { Goal } from "../domain/models";
import { useFinance } from "../data/store";
import { requiredContribution, savingsPlan } from "../domain/finance";
import {
  localDate, currentMonth, shiftMonth,
  dateValid,
  id,
  money,
  moneyInput,
  parseMoney,
  parseRate,
  percentInput,
} from "../domain/money";
import {
  Button,
  Copy,
  Empty,
  ErrorText,
  Field,
  Grid,
  Heading,
  Label,
  Page,
  Panel,
  Progress,
  Row,
  Value,
} from "../ui/components";
const blank = {
  name: "",
  start: "", date: "",
  target: "100000",
  saved: "0",
  contribution: "5000",
  rate: "0",
};
export default function Savings() {
  const { data, update } = useFinance();
  const [editing, setEditing] = useState<string | null>(null),
    [form, setForm] = useState(blank),
    [error, setError] = useState(""),
    [remove, setRemove] = useState<string | null>(null);
  const edit = (g?: Goal) => {
    setEditing(g?.id ?? "new");
    setForm(
      g
        ? {
            name: g.name, start:g.contributionStart ?? "", date: g.targetDate ?? "",
            target: moneyInput(g.target),
            saved: moneyInput(g.saved),
            contribution: moneyInput(g.monthlyContribution),
            rate: percentInput(g.annualNetRate),
          }
        : { ...blank },
    );
    setError("");
  };
  const save = () => {
    const target = parseMoney(form.target),
      saved = parseMoney(form.saved),
      contribution = parseMoney(form.contribution),
      rate = parseRate(form.rate);
    if (
      (form.start && !dateValid(form.start)) ||
      (form.date && !dateValid(form.date)) ||
      !form.name.trim() ||
      target === null ||
      target <= 0 ||
      saved === null ||
      contribution === null ||
      rate === null
    ) {
      setError("Enter a name, positive target, valid amounts and an optional YYYY-MM-DD date.");
      return;
    }
    const old = data.goals.find(x=>x.id===editing);
    const change = old ? saved-old.saved : 0;
    const g: Goal = {
      contributionStart: form.start || null,
      contributions: [...(old?.contributions ?? []), ...(change ? [{date:localDate(), amount:change}] : [])],
      id: editing === "new" ? id() : editing!,
      name: form.name.trim(),
      targetDate: form.date || null,
      target,
      saved,
      monthlyContribution: contribution,
      annualNetRate: rate,
    };
    update((s) => ({
      ...s,
      goals:
        editing === "new"
          ? [...s.goals, g]
          : s.goals.map((x) => (x.id === g.id ? g : x)),
    }));
    setEditing(null);
  };
  return (
    <Page
      title="Savings strategy"
      subtitle="Plan an emergency fund or another goal, track contributions and estimate how long it will take to reach it."
      action={<Button title="+ New goal" onPress={() => edit()} />}
    >
      {editing && (
        <Panel>
          <Heading>
            {editing === "new"
              ? "Create savings goal"
              : "Edit goal / update savings"}
          </Heading>
          <Field label="Target date (YYYY-MM-DD, optional)" value={form.date} onChangeText={date => setForm(s => ({ ...s, date }))} />
          <Grid>
            {(
              [
                { key: "name", label: "Goal name" },
                { key: "target", label: "Target (₱)" },
                { key: "saved", label: "Saved so far (₱)" },
                { key: "contribution", label: "Monthly contribution (₱)" },
                { key: "rate", label: "Estimated net annual rate (%)" },
              ] as const
            ).map((f) => (
              <Field
                key={f.key}
                label={f.label}
                value={form[f.key]}
                onChangeText={(v) => setForm((s) => ({ ...s, [f.key]: v }))}
                keyboardType={f.key === "name" ? "default" : "decimal-pad"}
              />
            ))}
          </Grid>
          <Field label="First monthly contribution date (YYYY-MM-DD, optional)" value={form.start} onChangeText={start=>setForm({...form,start})}/>
          <Copy>Changes to the saved amount are recorded as contributions or withdrawals today.</Copy>
          <Copy>
            Enter an after-tax annual rate only if verified; use 0% for a
            conservative contributions-only scenario. Goals are tracking labels,
            not additional bank balances.
          </Copy>
          <HelpButton topic="goals" label="How savings estimates work"/>
          <ErrorText error={error} />
          <Row>
            <Button title="Save goal" onPress={save} />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setEditing(null)}
            />
          </Row>
        </Panel>
      )}
      {data.goals.length === 0 && (
        <Empty
          title="No goals yet"
          description="Start with a realistic emergency savings goal."
        />
      )}
      <Grid min={325}>
        {data.goals.map((g) => {
          const p = savingsPlan(g);
          const required = requiredContribution(g);
          return (
            <Panel key={g.id}>
              <Heading>{g.name}</Heading>
              <Copy>Remaining {money(Math.max(0,g.target-g.saved))} · Estimated completion {p.reached?shiftMonth(currentMonth(),p.months):"unknown"} assuming contributions from next month.</Copy>
              {required!==null && <Copy>Required monthly {money(required)} from next month through the target month, ignoring interest.</Copy>}
              {g.contributions?.map((c,i)=><Copy key={i}>{c.date} · {money(c.amount)}</Copy>)}
              {g.targetDate && <Copy>Target date {g.targetDate}</Copy>}
              <Label>Saved so far</Label>
              <Value>{money(g.saved)}</Value>
              <Copy>Target {money(g.target)}</Copy>
              <Progress value={(g.saved / g.target) * 100} />
              <Copy>
                {money(g.monthlyContribution)} per month ·{" "}
                {(g.annualNetRate / 100).toFixed(2)}% estimated net annual rate
              </Copy>
              <Row>
                <Label>Projected time</Label>
                <Label>
                  {p.reached
                    ? p.months === 0
                      ? "Goal reached"
                      : p.months + " months"
                    : "Not within projection"}
                </Label>
              </Row>
              <Copy>
                Estimated contributions {money(p.contributions)} · Interest{" "}
                {money(p.interest)}
              </Copy>
              {remove === g.id ? (
                <Row>
                  <Button
                    title="Confirm remove"
                    variant="danger"
                    onPress={() => {
                      update((s) => ({
                        ...s,
                        goals: s.goals.filter((x) => x.id !== g.id),
                      }));
                      setRemove(null);
                      if (editing === g.id) setEditing(null);
                    }}
                  />
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setRemove(null)}
                  />
                </Row>
              ) : (
                <Row>
                  <Button
                    title="Edit / update saved"
                    variant="secondary"
                    onPress={() => edit(g)}
                  />
                  <Button
                    title="Remove"
                    variant="danger"
                    onPress={() => setRemove(g.id)}
                  />
                </Row>
              )}
            </Panel>
          );
        })}
      </Grid>
      <Panel>
        <Heading>Balance your priorities</Heading>
        <Copy>
          Keep enough for essential expenses and emergency needs. Allocate
          savings separately from your credit repayment budget. Projections use
          monthly compounding and end-of-month deposits, not actual bank daily
          interest or promotional rules.
        </Copy>
      </Panel>
    </Page>
  );
}

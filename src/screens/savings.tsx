import { useState } from "react";
import type { Goal } from "../domain/models";
import { useFinance } from "../data/store";
import { savingsPlan } from "../domain/finance";
import {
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
            name: g.name,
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
      !form.name.trim() ||
      target === null ||
      target <= 0 ||
      saved === null ||
      contribution === null ||
      rate === null
    ) {
      setError("Enter a name, positive target and valid amounts.");
      return;
    }
    const g: Goal = {
      id: editing === "new" ? id() : editing!,
      name: form.name.trim(),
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
      subtitle="Set a target, track contributions and estimate how long it will take to reach it."
      action={<Button title="+ New goal" onPress={() => edit()} />}
    >
      {editing && (
        <Panel>
          <Heading>
            {editing === "new"
              ? "Create savings goal"
              : "Edit goal / update savings"}
          </Heading>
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
          <Copy>
            Enter an after-tax annual rate only if verified; use 0% for a
            conservative contributions-only scenario. Goals are tracking labels,
            not additional bank balances.
          </Copy>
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
          return (
            <Panel key={g.id}>
              <Heading>{g.name}</Heading>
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

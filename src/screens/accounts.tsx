import { useState } from "react";
import { View } from "react-native";
import type { Account, AccountType } from "../domain/models";
import {
  id,
  money,
  moneyInput,
  parseMoney,
  parseRate,
  percentInput,
} from "../domain/money";
import { useFinance } from "../data/store";
import {
  Button,
  Choices,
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
import { useTheme } from "../ui/theme";
const types = ["credit", "debit", "bank", "wallet", "cash"] as const;
type Draft = {
  name: string;
  institution: string;
  type: AccountType;
  balance: string;
  limit: string;
  rate: string;
  minimum: string;
  cutoff: string;
  due: string;
  naffl: "yes" | "no";
};
const blank: Draft = {
  name: "",
  institution: "",
  type: "credit",
  balance: "0",
  limit: "",
  rate: "3",
  minimum: "",
  cutoff: "",
  due: "",
  naffl: "no",
};
const fromAccount = (a: Account): Draft => ({
  name: a.name,
  institution: a.institution,
  type: a.type,
  balance: moneyInput(a.balance),
  limit: moneyInput(a.limit),
  rate: percentInput(a.monthlyRate),
  minimum: a.minimumDue === null ? "" : moneyInput(a.minimumDue),
  cutoff: a.cutoffDay?.toString() ?? "",
  due: a.dueDay?.toString() ?? "",
  naffl: a.naffl ? "yes" : "no",
});
function day(s: string) {
  if (!s.trim()) return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : NaN;
}
export default function Accounts() {
  const { data, update } = useFinance();
  const t = useTheme();
  const [editing, setEditing] = useState<string | null>(null),
    [draft, setDraft] = useState<Draft>(blank),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<string | null>(null);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((old) => ({ ...old, [key]: value }));
  function edit(a?: Account) {
    setDraft(a ? fromAccount(a) : { ...blank });
    setEditing(a ? a.id : "new");
    setError("");
  }
  function save() {
    const balance = parseMoney(draft.balance),
      credit = draft.type === "credit",
      limit = credit ? parseMoney(draft.limit) : 0,
      rate = credit ? parseRate(draft.rate) : 0,
      minimum =
        credit && draft.minimum.trim() ? parseMoney(draft.minimum) : null,
      cutoff = credit ? day(draft.cutoff) : null,
      due = credit ? day(draft.due) : null;
    if (
      !draft.name.trim() ||
      !draft.institution.trim() ||
      balance === null ||
      limit === null ||
      rate === null ||
      (credit &&
        (limit <= 0 ||
          (draft.minimum.trim() && minimum === null) ||
          Number.isNaN(cutoff) ||
          Number.isNaN(due)))
    ) {
      setError(
        "Enter names, valid non-negative amounts, a positive credit limit, and days 1–31 (or leave unknown dates blank).",
      );
      return;
    }
    const a: Account = {
      id: editing === "new" ? id() : editing!,
      name: draft.name.trim(),
      institution: draft.institution.trim(),
      type: draft.type,
      balance,
      limit,
      monthlyRate: rate,
      minimumDue: minimum,
      cutoffDay: cutoff,
      dueDay: due,
      naffl: credit && draft.naffl === "yes",
    };
    update((s) => ({
      ...s,
      accounts:
        editing === "new"
          ? [...s.accounts, a]
          : s.accounts.map((x) => (x.id === a.id ? a : x)),
    }));
    setEditing(null);
  }
  return (
    <Page
      title="Cards & accounts"
      subtitle="Manually track credit cards, debit cards, bank accounts, cash and e-wallets."
      action={<Button title="+ Add account" onPress={() => edit()} />}
    >
      {editing && (
        <Panel>
          <Heading>
            {editing === "new" ? "Add account" : "Edit account"}
          </Heading>
          <Choices
            values={types}
            value={draft.type}
            onChange={(v) => set("type", v)}
          />
          <Grid>
            <Field
              label="Account nickname"
              value={draft.name}
              onChangeText={(v) => set("name", v)}
              placeholder="Rewards Platinum"
            />
            <Field
              label="Institution"
              value={draft.institution}
              onChangeText={(v) => set("institution", v)}
              placeholder="UnionBank"
            />
            <Field
              label={
                draft.type === "credit"
                  ? "Outstanding debt (₱)"
                  : "Actual available balance (₱)"
              }
              value={draft.balance}
              onChangeText={(v) => set("balance", v)}
              keyboardType="decimal-pad"
            />
          </Grid>
          {draft.type === "credit" && (
            <>
              <Grid>
                <Field
                  label="Credit limit (₱)"
                  value={draft.limit}
                  onChangeText={(v) => set("limit", v)}
                  keyboardType="decimal-pad"
                />
                <Field
                  label="Monthly interest (%)"
                  value={draft.rate}
                  onChangeText={(v) => set("rate", v)}
                  keyboardType="decimal-pad"
                />
                <Field
                  label="Minimum due (₱; optional)"
                  value={draft.minimum}
                  onChangeText={(v) => set("minimum", v)}
                  keyboardType="decimal-pad"
                />
                <Field
                  label="Statement cutoff day"
                  value={draft.cutoff}
                  onChangeText={(v) => set("cutoff", v)}
                  keyboardType="number-pad"
                />
                <Field
                  label="Reminder due day (verify SOA)"
                  value={draft.due}
                  onChangeText={(v) => set("due", v)}
                  keyboardType="number-pad"
                />
              </Grid>
              <Label>No annual fee for life?</Label>
              <Choices
                values={["yes", "no"] as const}
                value={draft.naffl}
                onChange={(v) => set("naffl", v)}
              />
            </>
          )}
          <Copy>
            Never enter full card numbers, PINs, CVVs or banking passwords.
            Avoid tracking the same debit and bank account balance twice.
          </Copy>
          <ErrorText error={error} />
          <Row>
            <Button title="Save account" onPress={save} />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setEditing(null)}
            />
          </Row>
        </Panel>
      )}
      {data.accounts.length === 0 && (
        <Empty
          title="No accounts"
          description="Add your first credit or debit account."
        />
      )}
      <Grid min={315}>
        {data.accounts.map((a) => (
          <Panel key={a.id}>
            <Row>
              <Label>
                {a.institution} · {a.type.toUpperCase()}
              </Label>
              {a.naffl && <Copy color={t.positive}>NAFFL</Copy>}
            </Row>
            <Heading>{a.name}</Heading>
            <Label>
              {a.type === "credit" ? "Outstanding debt" : "Balance"}
            </Label>
            <Value>{money(a.balance)}</Value>
            {a.type === "credit" && (
              <>
                <Row>
                  <Copy>Limit {money(a.limit)}</Copy>
                  <Copy>{((a.balance / a.limit) * 100).toFixed(1)}% used</Copy>
                </Row>
                <Progress
                  value={(a.balance / a.limit) * 100}
                  color={a.balance / a.limit > 0.3 ? t.warn : t.accent}
                />
                <Copy>
                  Available credit: {money(a.limit - a.balance)} ·{" "}
                  {(a.monthlyRate / 100).toFixed(2)}% monthly
                </Copy>
                <Copy>
                  Cutoff {a.cutoffDay ?? "unknown"} · Due reminder{" "}
                  {a.dueDay ?? "unknown"} · Minimum{" "}
                  {a.minimumDue === null ? "unknown" : money(a.minimumDue)}
                </Copy>
              </>
            )}
            {confirm === a.id ? (
              <>
                <Copy color={t.danger}>
                  Remove this account from your tracker? This does not close it
                  with the bank.
                </Copy>
                <Row>
                  <Button
                    title="Remove"
                    variant="danger"
                    onPress={() => {
                      update((s) => ({
                        ...s,
                        accounts: s.accounts.filter((x) => x.id !== a.id),
                      }));
                      setConfirm(null);
                      if (editing === a.id) setEditing(null);
                    }}
                  />
                  <Button
                    title="Keep account"
                    variant="secondary"
                    onPress={() => setConfirm(null)}
                  />
                </Row>
              </>
            ) : (
              <Row>
                <Button
                  title="Edit / update balance"
                  variant="secondary"
                  onPress={() => edit(a)}
                />
                <Button
                  title="Remove"
                  variant="danger"
                  onPress={() => setConfirm(a.id)}
                />
              </Row>
            )}
          </Panel>
        ))}
      </Grid>
    </Page>
  );
}

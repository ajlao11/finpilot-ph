import { HelpButton } from "../ui/help";
import { annualInterest, recordPayment } from "../domain/finance";
import { dateValid, localDate } from "../domain/money";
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
  lastFour: string; network: string; statement: string;
  name: string;
  institution: string;
  type: AccountType;
  balance: string;
  limit: string;
  rate: string;
  minimum: string;
  cutoff: string;
  due: string;
  fee: string;
  points: string;
  annual: string;
  tax: string;
  naffl: "yes" | "no";
};
const blank: Draft = {
  lastFour: "", network: "", statement: "",
  name: "",
  institution: "",
  type: "credit",
  balance: "0",
  limit: "",
  rate: "",
  minimum: "",
  cutoff: "",
  due: "",
  fee: "", points: "0", annual: "0", tax: "0",
  naffl: "no",
};
const fromAccount = (a: Account): Draft => ({
  lastFour: a.lastFour ?? "", network: a.network ?? "", statement: a.statementBalance == null ? "" : moneyInput(a.statementBalance),
  name: a.name,
  institution: a.institution,
  type: a.type,
  balance: moneyInput(a.balance),
  limit: moneyInput(a.limit),
  rate: percentInput(a.monthlyRate),
  minimum: a.minimumDue === null ? "" : moneyInput(a.minimumDue),
  cutoff: a.cutoffDay?.toString() ?? "",
  due: a.dueDay?.toString() ?? "",
  fee: a.annualFee == null ? "" : moneyInput(a.annualFee),
  points: String(a.points ?? 0), annual: percentInput(a.annualRate ?? 0), tax: percentInput(a.taxRate ?? 0),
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
    const fee = draft.fee ? parseMoney(draft.fee) : null;
    const annual = parseRate(draft.annual), tax = parseRate(draft.tax);
    if (annual === null || tax === null || (draft.fee && fee === null) || !/^\d{1,9}$/.test(draft.points)) {
      setError("Check the fee, whole reward points and rates from 0 to 100%.");
      return;
    }
    const history = data.accounts.find(x => x.id === editing)?.payments ?? [];
    if (!credit && history.length) return setError("Keep this account as credit to preserve its payment history.");
    if (
      !draft.name.trim() ||
      !draft.institution.trim() ||
      balance === null ||
      (draft.lastFour && !/^[0-9]{4}$/.test(draft.lastFour)) ||
      (credit && draft.statement && parseMoney(draft.statement) === null) ||
      limit === null ||
      rate === null ||
      (credit &&
        (limit <= 0 ||
          (draft.minimum.trim() && minimum === null) ||
          Number.isNaN(cutoff) ||
          Number.isNaN(due)))
    ) {
      setError(
        "Check names, amounts, last four digits, monthly rate, positive credit limit and days 1–31 (or leave unknown dates blank).",
      );
      return;
    }
    const a: Account = {
      id: editing === "new" ? id() : editing!,
      lastFour: draft.lastFour || null, network: credit && draft.network.trim() || null,
      statementBalance: credit ? parseMoney(draft.statement) : null,
      name: draft.name.trim(),
      institution: draft.institution.trim(),
      type: draft.type,
      balance,
      limit,
      monthlyRate: rate,
      minimumDue: minimum,
      cutoffDay: cutoff,
      dueDay: due,
      annualFee: credit ? fee : null, points: credit ? Number(draft.points) : 0,
      annualRate: credit ? 0 : annual, taxRate: credit ? 0 : tax, payments: history,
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
            <Field label="Last four digits only (optional)" value={draft.lastFour} maxLength={4} onChangeText={v=>set("lastFour",v)} keyboardType="number-pad"/>
            <Field
              label="Card product or account nickname"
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
          {draft.type !== "credit" && <Grid>
            <Field label="Gross annual interest (%)" value={draft.annual} onChangeText={v => set("annual", v)} keyboardType="decimal-pad" />
            <Field label="Assumed tax on interest (%)" value={draft.tax} onChangeText={v => set("tax", v)} keyboardType="decimal-pad" />
          </Grid>}
          {draft.type === "credit" && (
            <>
              <Grid>
                <Field
                  label="Network (optional)" value={draft.network} onChangeText={v=>set("network",v)}/>
                <Field label="Statement balance (PHP, optional)" value={draft.statement} keyboardType="decimal-pad" onChangeText={v=>set("statement",v)}/>
                <Field
                  label="Credit limit (₱)"
                  value={draft.limit}
                  onChangeText={(v) => set("limit", v)}
                  keyboardType="decimal-pad"
                />
                <Field
                  label="Monthly interest (%, required)"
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
              <Grid>
                <Field label="Listed annual fee (PHP, optional)" value={draft.fee} onChangeText={v => set("fee", v)} keyboardType="decimal-pad" />
                <Field label="Rewards points" value={draft.points} onChangeText={v => set("points", v)} keyboardType="number-pad" />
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
          <HelpButton topic={draft.type==="credit"?"cards":"accounts"} label="Help with account fields"/>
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
            <Heading>{a.name} {a.network} {a.lastFour ? "•••• "+a.lastFour : ""}</Heading>
            {a.statementBalance != null && <Copy>Statement {money(a.statementBalance)}</Copy>}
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
                  color={a.balance / a.limit > 0.3 ? t.warn : t.chart.fill}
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
            {a.type === "credit" ? <Payments account={a} /> : <Yield account={a} />}
            {confirm === a.id ? (
              <>
                <Copy color={t.danger}>
                  Archive this zero-balance account? History remains in your export.
                </Copy>
                <Row>
                  <Button
                    title="Confirm archive"
                    variant="danger"
                    onPress={() => {
                      update((s) => ({
                        ...s,
                        accounts: s.accounts.map(x => x.id === a.id ? {...x, archived:true} : x),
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
                  title={a.balance ? "Clear balance before archiving" : "Archive"} disabled={!!a.balance}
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

function Yield({ account }: { account: Account }) {
  const { gross, net } = annualInterest(account.balance, account.annualRate ?? 0, account.taxRate ?? 0);
  return <Copy>Annual estimate at {(account.annualRate ?? 0) / 100}% and {(account.taxRate ?? 0) / 100}% assumed tax.
    Gross {money(gross)}, net {money(net)}. Constant balance, no tiers or compounding.</Copy>;
}

function Payments({ account }: { account: Account }) {
  const { update } = useFinance();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(localDate());
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  return <>
    <Copy>Listed fee {account.annualFee == null ? "unknown" : money(account.annualFee)} · {account.points ?? 0} points</Copy>
    <Button variant="secondary" title={open ? "Close payments" : "Payments and history"} onPress={() => setOpen(!open)} />
    {open && <>
      {(account.payments ?? []).map((p, i) => <Copy key={i}>{p.date} · {money(p.amount)}</Copy>)}
      <Copy>Reduces debt only. Update the funding balance separately. Do not add this as an expense.</Copy>
      <Field label="Payment (PHP)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <Field label="Paid on (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <ErrorText error={error} />
      <Button title="Record payment" onPress={() => {
        const value = parseMoney(amount);
        if (!value || value > account.balance || !dateValid(date) || date > localDate())
          return setError("Use a valid past or current date and a payment up to the current balance.");
        update(s => ({ ...s, accounts: s.accounts.map(a => a.id === account.id ? recordPayment(a, date, value) : a) }));
        setAmount(""); setError("");
      }} />
    </>}
  </>;
}

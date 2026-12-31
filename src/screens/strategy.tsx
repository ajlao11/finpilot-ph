import { HelpButton } from "../ui/help";
import { useEffect, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { useFinance } from "../data/store";
import { debtPlan, accountTotals } from "../domain/finance";
import { currentMonth, shiftMonth, money, moneyInput, parseMoney } from "../domain/money";
import {
  Button, DataTable,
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
  Value,
} from "../ui/components";
import { useTheme } from "../ui/theme";
export default function Strategy() {
  const { data, update } = useFinance();
  const t = useTheme();
  const desktop = useWindowDimensions().width>=1000;
  const [budget, setBudget] = useState(
      moneyInput(data.settings.monthlyDebtBudget),
    ),
    [method, setMethod] = useState<"avalanche" | "snowball" | "custom">(data.settings.strategy ?? "avalanche"),
    [error, setError] = useState(""),
    [showAll, setShowAll] = useState(false);
  useEffect(() => {
    setBudget(moneyInput(data.settings.monthlyDebtBudget));
  }, [data.settings.monthlyDebtBudget]);
  const [extra,setExtra] = useState("0");
  const [once,setOnce] = useState("0");
  const [order,setOrder] = useState<string[]>([]);
  const ids = data.accounts.filter(a=>a.type==="credit").map(a=>a.id);
  const priority = [...order.filter(id=>ids.includes(id)),...ids.filter(id=>!order.includes(id))];
  const parsed = parseMoney(budget), recurring = parseMoney(extra), initial = parseMoney(once);
  const plans = (["avalanche","snowball","custom"] as const).map(m=>({
    method:m, plan:debtPlan(data.accounts,(parsed??0)+(recurring??0),m==="snowball"?m:"avalanche",600,initial??0,m==="custom"?priority:[])
  }));
  const p = plans.find(x=>x.method===method)!.plan,
    totals = accountTotals(data.accounts);
  const credit = data.accounts.filter((a) => a.type === "credit");
  return (
    <Page
      title="Credit card strategy"
      subtitle="Build an estimated payoff plan with your actual balances and a sustainable monthly budget."
    >
      <Panel>
        <Heading>Repayment assumptions</Heading>
        <HelpButton topic="strategy" label="How repayment estimates work"/>
        <Field
          label="Monthly debt repayment budget (₱)"
          value={budget}
          onChangeText={setBudget}
          keyboardType="decimal-pad"
        />
        <Field label="Extra monthly (PHP, scenario only)" value={extra} onChangeText={setExtra} keyboardType="decimal-pad"/>
        <Field label="First payment extra (PHP, scenario only)" value={once} onChangeText={setOnce} keyboardType="decimal-pad"/>
        <Choices
          values={["avalanche", "snowball", "custom"] as const}
          value={method}
          onChange={setMethod}
        />
        <Copy>
          {method==="custom" ? "Select a card to move it to the front after minimums." : method === "avalanche"
            ? "Avalanche: after known minimums, pay the highest interest rate first."
            : "Snowball: after known minimums, target the smallest balance first."}
        </Copy>
        {method==="custom" && priority.map((id,i)=><Button key={id} variant="secondary" title={(i+1)+". "+credit.find(a=>a.id===id)!.name} onPress={()=>setOrder([id,...priority.filter(x=>x!==id)])}/>)}
        <ErrorText error={error} />
        <Button
          title="Save base monthly budget"
          onPress={() => {
            if (parsed === null) {
              setError("Enter a valid amount.");
              return;
            }
            update((s) => ({
              ...s,
              settings: { ...s.settings, monthlyDebtBudget: parsed },
            }));
            setError("");
          }}
        />
      </Panel>
      {p.unknownMinimum.length > 0 && (
        <Panel>
          <Heading>Confirm minimum payments</Heading>
          <Copy color={t.warn}>
            Missing statement minimums for {p.unknownMinimum.join(", ")}. This
            projection allocates no reserve to unknown minimums. Verify and
            update them in Accounts before following the plan.
          </Copy>
        </Panel>
      )}
      {parsed===null || recurring===null || initial===null ? <Copy>Enter valid amounts to calculate.</Copy> : <>
      <Grid>{plans.map(({method,plan})=><Metric key={method} label={method}
        value={plan.status==="paid"?money(plan.interest):"No payoff"}
        detail={plan.status==="paid"?plan.rows.length+" months · estimated interest"+(plans[1].plan.status==="paid"?" · "+money(plans[1].plan.interest-plan.interest)+" saved vs snowball":""):"Check budget or horizon"}/>)}</Grid>
      {p.status === "insufficient" && (
        <Panel>
          <Heading>Budget needs review</Heading>
          <Copy color={t.danger}>
            The entered budget does not cover known minimums or current
            estimated interest. Check your latest statements and consider
            contacting the issuer for an affordable arrangement.
          </Copy>
        </Panel>
      )}
      {p.status === "horizon" && (
        <Panel>
          <Copy color={t.warn}>
            Not repaid within 600 months; this is not a complete payoff
            estimate.
          </Copy>
        </Panel>
      )}
      <Grid>
        <Metric
          label="Estimated payoff"
          value={
            p.status === "paid" ? p.rows.length ? shiftMonth(currentMonth(), p.rows.length) + " (" + p.rows.length + " months)" : "No debt" : "Not projected"
          }
        />
        <Metric
          label="Estimated interest"
          value={money(p.interest)}
          detail={
            p.status === "paid"
              ? "Over full plan"
              : "Over projected months only"
          }
        />
        <Metric label="Total projected payments" value={money(p.paid)} />
      </Grid>
      <Panel>
        <Heading>Monthly schedule</Heading>
        <Copy>
          Interest applied to opening balances, before each month’s payment. No
          new purchases or fees. Issuer interest may be calculated daily. Do not
          treat this as an exact statement payoff quote.
        </Copy>
        {desktop && p.rows.length>0 ? <DataTable
          headers={["Month","Payment","Interest","Remaining","Utilization","Allocation"]}
          rows={p.rows.slice(0,showAll?600:12).map(r=>[
            String(r.month),money(r.payment),money(r.interest),money(r.remaining),
            totals.limit?(r.remaining/totals.limit*100).toFixed(1)+"%":"Unknown",
            credit.filter(a=>r.allocations[a.id]>0).map(a=>a.name+" "+money(r.allocations[a.id])).join("\n")
          ])}/> : p.rows.slice(0, showAll ? 600 : 12).map((r) => (
          <View
            key={r.month}
            style={{
              gap: 4,
              paddingVertical: 7,
              borderBottomWidth: 1,
              borderBottomColor: t.border,
            }}
          >
            <Row>
              <Label>Month {r.month}</Label>
              <Value>{money(r.remaining)}</Value>
            </Row>
            <Progress
              value={totals.debt ? (r.remaining / totals.debt) * 100 : 0}
            />
            <Copy>
              {totals.limit ? (r.remaining/totals.limit*100).toFixed(1)+"% utilization · " : ""}Payment {money(r.payment)} · Interest {money(r.interest)}
            </Copy>
            <Copy>
              {credit
                .filter((a) => r.allocations[a.id] > 0)
                .map((a) => a.name + ": " + money(r.allocations[a.id]))
                .join(" · ")}
            </Copy>
          </View>
        ))}
        {p.rows.length === 0 && <Copy>No schedule to display.</Copy>}
        {p.rows.length > 12 && (
          <Button
            variant="secondary"
            title={showAll ? "Show fewer months" : "Show all months"}
            onPress={() => setShowAll((v) => !v)}
          />
        )}
      </Panel>
      <Panel>
        <Copy>Payoff month assumes the first payment next month, fixed rates and no new charges.</Copy>
        <Heading>Card usage & billing reminders</Heading>
        <Copy>
          Until carried balances are cleared, avoid new purchases on cards
          charging interest. Only use a zero-balance card for spending already
          covered by cash; pay its full statement by the actual due date.
        </Copy>
        {credit.map((a) => (
          <View
            key={a.id}
            style={{
              gap: 4,
              borderBottomColor: t.border,
              borderBottomWidth: 1,
              paddingVertical: 8,
            }}
          >
            <Row>
              <Label>{a.name}</Label>
              <Copy color={a.balance > 0 ? t.warn : t.positive}>
                {a.balance > 0 ? "Repayment priority" : "Keep paid in full"}
              </Copy>
            </Row>
            <Copy>
              Cutoff: {a.cutoffDay ?? "Check statement"} · Due day reminder:{" "}
              {a.dueDay ?? "Check statement"} ·{" "}
              {a.naffl ? "NAFFL" : "Review annual fee"}
            </Copy>
            <Copy>
              {a.cutoffDay
                ? "After your statement closes, purchases may fall into the next billing cycle depending on posting."
                : "Enter cutoff day in Accounts to plan purchases."}{" "}
              Grace periods apply only when eligible.
            </Copy>
          </View>
        ))}
        <Copy>
          Limit increases and new cards are optional. Consider lower carried
          debt and consistent full payments before applying.
        </Copy>
      </Panel>
      </>}
    </Page>
  );
}

import { useEffect, useState } from "react";
import { useAuth } from "../data/auth";
import { forecast, type Occurrence } from "../domain/calendar";
import { localDate, billDate } from "../domain/money";
import { View } from "react-native";
import { router } from "expo-router";
import { useFinance } from "../data/store";
import {
  accountTotals,
  debtPlan,
  monthSummary,
  upcomingStatements,
} from "../domain/finance";
import { money, currentMonth } from "../domain/money";
import {
  Button,
  Copy,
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
export default function Dashboard() {
  const { data } = useFinance();
  const t = useTheme();
  const a = accountTotals(data.accounts);
  const p = debtPlan(data.accounts, data.settings.monthlyDebtBudget);
  const m = monthSummary(data.bills, data.expenses, currentMonth());
  const steps = p.rows.slice(0, 8);
  return (
    <Page
      title={data.settings.displayName ? "Overview for "+data.settings.displayName : "Your financial overview"}
      subtitle="Track your balances, commitments and next financial milestones."
    >
      {!data.accounts.length && !data.goals.length && !data.bills.length && !data.expenses.length && (
        <Panel>
          <Heading>Welcome to PUNDO</Heading>
          <Copy>Your overview is empty. Add an account to start tracking balances.</Copy>
          <Button title="Add your first account" onPress={() => router.navigate("/accounts")} />
        </Panel>
      )}
      <Grid min={158}>
        <Metric label="Tracked net worth" value={money(a.liquid-a.debt)} detail="Liquid assets less card liabilities" />
        <Metric label="Recorded income" value={money(m.income)} detail="This month" />
        <Metric label="Monthly surplus" value={money(m.income-m.total)} detail="Recorded income less spending" />
        <Metric
          label="Outstanding credit debt"
          value={money(a.debt)}
          detail="Credit cards only"
        />
        <Metric
          label="Available credit"
          value={money(a.available)}
          detail={`Total limit ${money(a.limit)}`}
        />
        <Metric
          label="Tracked liquid balances"
          value={money(a.liquid)}
          detail="Bank, debit, wallet and cash"
        />
        <Metric
          label="Recorded spending this month"
          value={money(m.total)}
          detail={`${money(m.unpaid)} in bills unpaid`}
        />
      </Grid>
      <Reminders />
      {m.income+m.total>0 && <Grid>
        <Panel>
          <Heading>Income and spending</Heading>
          {[["Income",m.income],["Spending",m.total]].map(([label,amount])=>
            <View key={label} style={{gap:6}}>
              <Label>{label} {money(Number(amount))}</Label>
              <Progress color={label==="Income"?t.chart.income:t.chart.spending} value={Number(amount)*100/Math.max(m.income,m.total)}/>
            </View>)}
        </Panel>
        <Panel>
          <Heading>Spending by category</Heading>
          {!m.total && <Copy>No spending recorded.</Copy>}
          {Object.entries(m.byCategory).sort((a,b)=>b[1]-a[1]).map(([label,amount])=>
            <View key={label} style={{gap:6}}>
              <Label>{label} {money(amount)}</Label>
              <Progress value={amount*100/m.total}/>
            </View>)}
        </Panel>
      </Grid>}
      <Grid min={340}>
        <View style={{ gap: 12 }}>
          <Panel>
            <Row>
              <Heading>Credit utilization</Heading>
              <Value
                color={
                  a.utilization !== null && a.utilization > 30
                    ? t.warn
                    : t.positive
                }
              >
                {a.utilization === null ? "—" : a.utilization.toFixed(1) + "%"}
              </Value>
            </Row>
            <Progress
              value={a.utilization ?? 0}
              color={
                a.utilization !== null && a.utilization > 30 ? t.warn : t.chart.fill
              }
            />
            <Copy>
              Available credit is borrowing capacity, not savings. Lower carried
              debt reduces interest exposure.
            </Copy>
            <Button
              title="Manage accounts"
              variant="secondary"
              onPress={() => router.navigate("/accounts")}
            />
          </Panel>
          <Panel>
            <Heading>Statement reminders · {currentMonth()}</Heading>
            {upcomingStatements(data.accounts).map((s) => (
              <View key={s.id} style={{ gap: 4 }}>
                <Label>{s.name}</Label>
                <Copy>
                  Cutoff: {s.cutoff ?? "Not entered"} · Due:{" "}
                  {s.dueDay ? "day " + s.dueDay : "Check statement"}
                </Copy>
              </View>
            ))}
            {!data.accounts.some((x) => x.type === "credit") && (
              <Copy>Add credit cards to see cutoff reminders.</Copy>
            )}
          </Panel>
        </View>
        <Panel>
          <Heading>Debt repayment projection</Heading>
          <Value>
            {p.status === "paid"
              ? p.rows.length
                ? p.rows.length + " months"
                : "Debt-free"
              : "Review budget"}
          </Value>
          <Copy>
            At {money(data.settings.monthlyDebtBudget)} per month ·{" "}
            {money(p.interest)} estimated interest
            {p.status !== "paid" ? " so far" : ""}
          </Copy>
          {steps.map((r) => (
            <View key={r.month} style={{ gap: 3 }}>
              <Row>
                <Label>Month {r.month}</Label>
                <Label>{money(r.remaining)}</Label>
              </Row>
              <Progress value={a.debt ? (r.remaining / a.debt) * 100 : 0} />
            </View>
          ))}
          <Button
            title="Open strategy"
            onPress={() => router.navigate("/strategy")}
          />
        </Panel>
      </Grid>
      <Grid min={300}>
        <Panel>
          <Heading>Savings goals</Heading>
          {data.goals.length === 0 && (
            <Copy>No goals yet. Start with a cash buffer.</Copy>
          )}
          {data.goals.map((g) => (
            <View key={g.id} style={{ gap: 4 }}>
              <Row>
                <Label>{g.name}</Label>
                <Label>
                  {money(g.saved)} / {money(g.target)}
                </Label>
              </Row>
              <Progress value={(g.saved / g.target) * 100} />
            </View>
          ))}
          <Button
            title="Plan savings"
            variant="secondary"
            onPress={() => router.navigate("/savings")}
          />
        </Panel>
      </Grid>
      <Panel>
        <Heading>Recent transactions</Heading>
        {[...data.expenses].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(e =>
          <Copy key={e.id}>{e.date} · {e.name} · {e.kind ?? "expense"} · {money(e.amount)}</Copy>)}
        {!data.expenses.length && <Copy>Add income or expenses in Bills.</Copy>}
        <Button title="View upcoming payments and cash forecast" onPress={()=>router.navigate("/calendar")} />
      </Panel>
      <Panel>
        <Heading>Next action</Heading>
        <Copy>
          {a.debt > 0
            ? "Prioritize repayment: make at least each statement minimum by its actual due date, then direct extra money toward higher-interest debt. Avoid new revolving purchases."
            : "Set a savings target and track your monthly spending. Pay credit card statements in full when affordable."}
        </Copy>
      </Panel>
    </Page>
  );
}

function Reminders() {
  const {client} = useAuth();
  const {data} = useFinance();
  const [rows,setRows] = useState<Occurrence[]>();
  const [failed,setFailed] = useState(false);
  const [attempt,retry] = useState(0);
  const today = localDate();
  const horizon = new Date(Date.parse(today)+(data.settings.reminderDays??3)*86400000).toISOString().slice(0,10);
  const end = billDate(today.slice(0,7),31);
  useEffect(()=>{
    let active = true;
    setFailed(false);
    setRows(undefined);
    client.api<Occurrence[]>("v1/calendar?from="+today.slice(0,7)+"-01&to="+(end>horizon?end:horizon))
      .then(r=>{if(active)setRows(r);}).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[client,data,today,horizon,end,attempt]);
  if(failed) return <Button title="Reload reminders" onPress={()=>retry(x=>x+1)}/>;
  if(!rows) return <Copy>Loading reminders...</Copy>;
  const upcoming = rows.filter(e=>e.status!=="paid" && (e.status==="overdue" || e.date>=today && e.date<=horizon));
  const plan = forecast(accountTotals(data.accounts).liquid, rows.filter(e=>e.date<=end));
  return <Panel>
    <Heading>Reminders through {horizon}</Heading>
    {!upcoming.length && <Copy>No upcoming events or overdue bills this month.</Copy>}
    {upcoming.map(e=><Copy key={e.id+e.date+e.category}>{e.date} · {e.name} · {e.category} · {e.status} {e.amount!==null?money(e.amount):""}</Copy>)}
    <Heading>Projected remaining cash {money(plan.remaining)}</Heading>
    <Copy>Current cash plus planned income less this month's unpaid bills, scheduled payments and savings. Assumes every plan is still pending. Excludes {plan.unknown} unknown amounts.</Copy>
    <Button title="Open calendar" onPress={()=>router.navigate("/calendar")}/>
  </Panel>;
}

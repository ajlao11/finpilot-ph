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
      title="Your financial overview"
      subtitle="Track your balances, commitments and next financial milestones."
    >
      <Grid min={158}>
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
                a.utilization !== null && a.utilization > 30 ? t.warn : t.accent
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

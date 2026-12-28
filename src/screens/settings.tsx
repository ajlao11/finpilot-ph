import { useEffect, useState } from "react";
import { useFinance } from "../data/store";
import { moneyInput, parseMoney } from "../domain/money";
import {
  Button,
  Choices,
  Copy,
  ErrorText,
  Field,
  Heading,
  Page,
  Panel,
  Row,
} from "../ui/components";
export default function Settings() {
  const { data, update, reset } = useFinance();
  const [income, setIncome] = useState(moneyInput(data.settings.monthlyIncome)),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"demo" | "empty" | null>(null);
  useEffect(() => {
    setIncome(moneyInput(data.settings.monthlyIncome));
  }, [data.settings.monthlyIncome]);
  return (
    <Page title="Settings" subtitle="Manage local preferences and demo data.">
      <Panel>
        <Heading>Appearance</Heading>
        <Choices
          values={["system", "light", "dark"] as const}
          value={data.settings.theme}
          onChange={(theme) =>
            update((s) => ({ ...s, settings: { ...s.settings, theme } }))
          }
        />
      </Panel>
      <Panel>
        <Heading>Monthly income</Heading>
        <Field
          label="Monthly take-home income (₱; optional)"
          value={income}
          onChangeText={setIncome}
          keyboardType="decimal-pad"
        />
        <ErrorText error={error} />
        <Button
          title="Save income"
          onPress={() => {
            const n = parseMoney(income);
            if (n === null) {
              setError("Enter a valid amount.");
              return;
            }
            setError("");
            update((s) => ({
              ...s,
              settings: { ...s.settings, monthlyIncome: n },
            }));
          }}
        />
      </Panel>
      <Panel>
        <Heading>Data & privacy</Heading>
        <Copy>
          Manual tracking only. Data is stored in AsyncStorage on the current
          device/browser, not encrypted by FinPilot and not synced to a server.
          Do not enter account credentials or card numbers. Use sample data
          until authentication and secure storage are implemented.
        </Copy>
        <Copy>
          {data.demo
            ? "Your workspace was initialized with example values."
            : "Your workspace uses your own manually entered values."}
        </Copy>
        {confirm ? (
          <>
            <Copy>
              Replace all local accounts, goals, bills, expenses and settings?
              This cannot be undone.
            </Copy>
            <Row>
              <Button
                title="Confirm replacement"
                variant="danger"
                onPress={() => {
                  reset(confirm === "demo");
                  setIncome("0.00");
                  setConfirm(null);
                }}
              />
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setConfirm(null)}
              />
            </Row>
          </>
        ) : (
          <Row>
            <Button
              title="Load demo data"
              variant="secondary"
              onPress={() => setConfirm("demo")}
            />
            <Button
              title="Start with empty data"
              variant="danger"
              onPress={() => setConfirm("empty")}
            />
          </Row>
        )}
      </Panel>
      <Panel>
        <Heading>FinPilot PH · MVP</Heading>
        <Copy>
          Local-first Expo starter. Estimates are planning tools, not bank
          statements or personalized professional financial advice. See source
          links under Explore.
        </Copy>
      </Panel>
    </Page>
  );
}

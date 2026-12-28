import { useState } from "react";
import { Linking, View } from "react-native";
import { cardProducts, savingsProducts } from "../data/catalog";
import {
  Button,
  Choices,
  Copy,
  Field,
  Grid,
  Heading,
  Label,
  Page,
  Panel,
  Row,
  Value,
  ErrorText,
} from "../ui/components";
import { money, parseMoney, parseRate } from "../domain/money";
export default function Explore() {
  const [section, setSection] = useState<"Credit cards" | "Savings accounts">(
      "Credit cards",
    ),
    [filter, setFilter] = useState<
      "All" | "Rewards" | "Cashback" | "No annual fee"
    >("All"),
    [q, setQ] = useState(""),
    [compare, setCompare] = useState<string[]>([]),
    [principal, setPrincipal] = useState("10000"),
    [tax, setTax] = useState("20"),
    [error, setError] = useState("");
  const term = q.toLowerCase().trim(),
    balance = parseMoney(principal),
    taxRate = parseRate(tax);
  const cards = cardProducts.filter(
    (c) =>
      (filter === "All" || filter === c.category) &&
      (c.name + " " + c.bank).toLowerCase().includes(term),
  );
  const deposits = savingsProducts
    .filter((c) => (c.name + " " + c.bank).toLowerCase().includes(term))
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
  const open = (url: string) => {
    setError("");
    Linking.openURL(url).catch(() =>
      setError("Unable to open source link. Check your connection."),
    );
  };
  return (
    <Page
      title="Explore Philippine finance"
      subtitle="Compare card benefits and savings products using a curated, source-linked catalog."
    >
      <Choices
        values={["Credit cards", "Savings accounts"] as const}
        value={section}
        onChange={setSection}
      />
      <Field
        label="Search products or banks"
        value={q}
        onChangeText={setQ}
        placeholder="e.g. BPI"
      />
      <ErrorText error={error} />
      <Panel>
        <Copy>
          Sources checked December 28, 2026. This is a static snapshot—not a
          live rate or promo feed. Verify exact eligibility, fees, exclusions,
          tax and current rates directly with each issuer. Avoid spending just
          to qualify for rewards.
        </Copy>
      </Panel>
      {section === "Credit cards" ? (
        <>
          <Choices
            values={["All", "Rewards", "Cashback", "No annual fee"] as const}
            value={filter}
            onChange={setFilter}
          />
          {compare.length > 0 && (
            <Panel>
              <Row>
                <Heading>Compare selected cards ({compare.length}/2)</Heading>
                <Button
                  title="Clear"
                  variant="secondary"
                  onPress={() => setCompare([])}
                />
              </Row>
              <Grid>
                {cardProducts
                  .filter((c) => compare.includes(c.id))
                  .map((c) => (
                    <Panel key={c.id}>
                      <Label>{c.bank}</Label>
                      <Heading>{c.name}</Heading>
                      <Copy>{c.headline}</Copy>
                      {c.cons.map((v) => (
                        <Copy key={v}>• {v}</Copy>
                      ))}
                    </Panel>
                  ))}
              </Grid>
            </Panel>
          )}
          <Grid min={310}>
            {cards.map((c) => (
              <Panel key={c.id}>
                <Label>
                  {c.bank} · {c.category}
                </Label>
                <Heading>{c.name}</Heading>
                <Value>{c.headline}</Value>
                <Label>Advantages</Label>
                {c.pros.map((v) => (
                  <Copy key={v}>+ {v}</Copy>
                ))}
                <Label>Considerations</Label>
                {c.cons.map((v) => (
                  <Copy key={v}>• {v}</Copy>
                ))}
                <Row>
                  <Button title="Official terms" onPress={() => open(c.url)} />
                  <Button
                    title={
                      compare.includes(c.id) ? "Remove comparison" : "Compare"
                    }
                    variant="secondary"
                    disabled={!compare.includes(c.id) && compare.length >= 2}
                    onPress={() =>
                      setCompare((old) =>
                        old.includes(c.id)
                          ? old.filter((x) => x !== c.id)
                          : [...old, c.id],
                      )
                    }
                  />
                </Row>
              </Panel>
            ))}
          </Grid>
          {cards.length === 0 && <Copy>No results.</Copy>}
        </>
      ) : (
        <>
          <Panel>
            <Heading>Illustrative annual interest calculator</Heading>
            <Grid>
              <Field
                label="Example deposit (₱)"
                value={principal}
                onChangeText={setPrincipal}
                keyboardType="decimal-pad"
              />
              <Field
                label="Assumed withholding tax (%)"
                value={tax}
                onChangeText={setTax}
                keyboardType="decimal-pad"
              />
            </Grid>
            <Copy>
              Simple gross interest at shown base rate, less entered estimated
              tax; no compounding, tiers, promo bonuses or fees. Confirm your
              applicable tax. Bank deposits and ordinary wallet balances are
              different products.
            </Copy>
          </Panel>
          <Grid min={310}>
            {deposits.map((s) => (
              <Panel key={s.id}>
                <Label>
                  {s.bank} · {s.kind}
                </Label>
                <Heading>{s.name}</Heading>
                <Value>{s.headline}</Value>
                <Copy>{s.conditions}</Copy>
                {s.rate !== null && balance !== null && taxRate !== null && (
                  <>
                    <Label>Illustrative net annual interest</Label>
                    <Heading>
                      {money(
                        Math.round(
                          ((balance * s.rate) / 100) * (1 - taxRate / 10000),
                        ),
                      )}
                    </Heading>
                  </>
                )}
                <Button title="Check bank terms" onPress={() => open(s.url)} />
              </Panel>
            ))}
          </Grid>
          {deposits.length === 0 && <Copy>No results.</Copy>}
        </>
      )}
    </Page>
  );
}

import { useEffect } from "react";
import { useFinance } from "../data/store";
import { useAuth } from "../data/auth";
import { annualInterest } from "../domain/finance";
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
  const [section, setSection] = useState<"Credit cards" | "Savings accounts" | "Directory">(
      "Directory",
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
        values={["Credit cards", "Savings accounts", "Directory"] as const}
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
          Bundled examples dated December 28, 2026 are unverified. Directory shows server records and source dates. Verify exact eligibility, fees, exclusions,
          tax and current rates directly with each issuer. Avoid spending just
          to qualify for rewards.
        </Copy>
      </Panel>
      {section === "Directory" ? <Directory search={term} open={open} /> : section === "Credit cards" ? (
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
                        annualInterest(balance, Math.round(s.rate * 100), taxRate).net,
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

type Product = {
  id?: string;
  name: string; type: string; source: string; provider?: string; verified?: string;
  annualFee?: number; conditions?: string; eligibility?: string; travel?: string; cashback?: string;
  rewards?: string; advantages?: string; disadvantages?: string;
  baseRate?: number; promoRate?: number; balanceLimit?: number;
};
function Directory({ search, open }: { search: string; open: (url: string) => void }) {
  const { client } = useAuth();
  const {data,update} = useFinance();
  const favorites = data.settings.favorites ?? [];
  const [products, setProducts] = useState<Product[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      client.api<{ products: Product[]; checkedDate: string }>("v1/catalog"),
      client.api<{ id:string; details: Product }[]>("v1/products"),
    ]).then(([starter, managed]) => {
      if (active) setProducts([...managed.map(row => ({...row.details,id:row.id})),
        ...starter.products.map(p => ({ ...p, conditions: "Source checked " + starter.checkedDate + ". Terms unverified." }))]);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [client]);
  if (failed) return <Copy>Could not load products. Reopen Directory to retry.</Copy>;
  if (!products) return <Copy>Loading directory…</Copy>;
  const list = products.filter(p => [p.name, p.provider, p.type].join(" ").toLowerCase().includes(search)).sort((a,b)=>Number(favorites.includes(b.id??""))-Number(favorites.includes(a.id??"")) || a.name.localeCompare(b.name));
  if (!list.length) return <Copy>No matching providers or products.</Copy>;
  return <Grid min={310}>{list.map((p, i) => <Panel key={i}>
    <Label>{p.provider} · {p.type}</Label>
    <Heading>{p.name}</Heading>
    <Copy>{p.verified ? "Verified " + p.verified : "Unverified"}</Copy>
    {p.annualFee != null && <Copy>Annual fee {money(p.annualFee)}</Copy>}
    {p.baseRate != null && <Copy>Base {p.baseRate / 100}%</Copy>}
    {p.promoRate != null && <Copy>Promotional {p.promoRate / 100}%</Copy>}
    {p.balanceLimit != null && <Copy>Balance limit {money(p.balanceLimit)}</Copy>}
    {(["rewards", "cashback", "travel", "eligibility", "advantages", "disadvantages", "conditions"] as const)
      .map(key => p[key] ? <Copy key={key}>{key.toUpperCase()} · {p[key]}</Copy> : null)}
    {p.id && <Button title={favorites.includes(p.id)?"Unbookmark":"Bookmark"} variant="secondary" onPress={()=>
      update(s=>({...s,settings:{...s.settings,favorites:favorites.includes(p.id!)?favorites.filter(id=>id!==p.id):[...favorites,p.id!]}}))}/>}
    <Button title="Provider source" onPress={() => open(p.source)} />
  </Panel>)}</Grid>;
}

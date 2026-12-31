import { HelpButton } from "../ui/help";
import { useEffect, useState } from "react";
import { ProductGrid } from "./product-grid";
import { useAuth } from "../data/auth";
import { useFinance } from "../data/store";
import { annualInterest } from "../domain/finance";
import {
  category, feeOptions, initialFilters, pageOf, sorting, tabs, toggleItem, type Listing,
} from "../domain/marketplace";
import { money, parseMoney, parseRate } from "../domain/money";
import { Button, Choices, Copy, Field, Heading, Label, Page, Panel, Row } from "../ui/components";
import { useTheme } from "../ui/theme";
import ProductDetails from "./product-details";

function options(values:string[]) {
  return ["All", ...Array.from(new Set(values)).sort()];
}

export default function Explore() {
  const {client} = useAuth();
  const {data,update} = useFinance();
  const t = useTheme();
  const [catalog,setCatalog] = useState<Listing[]>();
  const [failed,setFailed] = useState(false);
  const [revision,reload] = useState(0);
  const [tab,setTab] = useState<typeof tabs[number]>("Credit Cards");
  const [filters,setFilters] = useState(initialFilters);
  const [expanded,setExpanded] = useState(false);
  const [page,setPage] = useState(1);
  const [compare,setCompare] = useState<string[]>([]);
  const [opened,setOpened] = useState<Listing[]>([]);
  const [principal,setPrincipal] = useState("10000");
  const [tax,setTax] = useState("20");
  const [calculator,setCalculator] = useState(false);

  useEffect(()=>{
    let active=true;
    setFailed(false);
    setCatalog(undefined);
    client.api<Listing[]>("v1/products").then(rows=>{
      if (!Array.isArray(rows)) throw Error("Unexpected catalog response");
      if (active) setCatalog(rows);
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[client,revision]);

  function filter(change: Partial<typeof filters>) {
    setFilters(old=>({...old,...change}));
    setPage(1);
  }
  const favorites = data.settings.favorites ?? [];
  const credit = tab==="Credit Cards";
  const pool = (catalog??[]).filter(r=>(r.details.type==="credit")===credit);
  const selected = pool.filter(r=>compare.includes(r.id));
  const result = pageOf(pool,filters,favorites,page);
  const balance = parseMoney(principal), taxRate = parseRate(tax);
  const nav = <Row>
    <Button title="Previous" variant="secondary" disabled={result.current<=1}
      onPress={()=>setPage(result.current-1)}/>
    <Label>Page {result.current} of {result.pages}</Label>
    <Button title="Next" variant="secondary" disabled={result.current>=result.pages}
      onPress={()=>setPage(result.current+1)}/>
  </Row>;
  return <Page title="Explore" subtitle="Compare Philippine financial products. Check issuer terms before applying. Approval is never guaranteed.">
    <Choices values={tabs} value={tab} onChange={v=>{
      setTab(v); filter(initialFilters); setCompare([]); setExpanded(false);
    }}/>
    {failed ? <Panel>
      <Heading>Catalog unavailable</Heading>
      <Copy>Check your connection and the API catalog migration.</Copy>
      <Button title="Retry" onPress={()=>reload(n=>n+1)}/>
    </Panel> : !catalog ? <Copy>Loading catalog...</Copy> : <>
      <Panel>
        <Field label="Search products or providers" value={filters.search}
          onChangeText={search=>filter({search})} placeholder={credit?"Bank, card or network":"Bank, wallet or account"}/>
        <Row>
          <Button title={expanded?"Hide filters":"Filters"} variant="secondary" onPress={()=>setExpanded(!expanded)}/>
          <Button title={filters.favorites?"Show all":"Favorites"} variant={filters.favorites?"primary":"secondary"}
            onPress={()=>filter({favorites:!filters.favorites})}/>
          <Button title="Reset" variant="secondary" onPress={()=>filter(initialFilters)}/>
          <Button title="Refresh" variant="secondary" onPress={()=>reload(n=>n+1)}/>
        </Row>
        {expanded && <>
          <Label>Provider</Label>
          <Choices values={options(pool.map(r=>r.details.provider))} value={filters.provider} onChange={provider=>filter({provider})}/>
          <Label>Category</Label>
          <Choices values={options(pool.map(r=>category(r.details)))} value={filters.category} onChange={category=>filter({category})}/>
          <Label>Availability</Label>
          <Choices values={["All","active","unverified","legacy","discontinued"]} value={filters.status} onChange={status=>filter({status})}/>
          {credit && <>
            <Label>Principal annual fee</Label>
            <Choices values={feeOptions} value={filters.fee} onChange={fee=>filter({fee})}/>
            <Copy>Unknown includes monthly and non-PHP charges. Open details for billing terms.</Copy>
          </>}
        </>}
        {!credit && <>
          <Label>Sort by base annual rate</Label>
          <Choices values={sorting} value={filters.sort} onChange={sort=>filter({sort})}/>
          <Button title={calculator?"Hide estimate":"Estimate annual interest"} variant="secondary" onPress={()=>setCalculator(!calculator)}/>
          {calculator && <>
            <HelpButton topic="rates" label="How interest is estimated"/>
            <Field label="Example deposit (PHP)" value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad"/>
            <Field label="Assumed withholding tax (%)" value={tax} onChangeText={setTax} keyboardType="decimal-pad"/>
            <Copy>Simple annual estimate using the published base rate and your tax assumption. Excludes compounding, promotions and fees. Wallet funds are separate from bank deposits.</Copy>
            {(balance===null||taxRate===null) && <Copy color={t.danger}>Enter a valid amount and a tax rate from 0 to 100%.</Copy>}
          </>}
        </>}
      </Panel>
      {selected.length>0 && <Panel>
        <Heading>Comparison ({selected.length}/2)</Heading>
        <Copy>{selected.map(r=>r.details.provider+" "+r.details.name).join(" / ")}</Copy>
        <Row>
          <Button title="Compare products" disabled={selected.length!==2} onPress={()=>setOpened(selected)}/>
          <Button title="Clear selection" variant="secondary" onPress={()=>setCompare([])}/>
        </Row>
      </Panel>}
      <Heading>{result.total} of {pool.length} products</Heading>
      <Copy>{[filters.provider,filters.category,filters.status,filters.fee].filter(v=>v!=="All"&&v!=="Any fee").join(" / ") || "All providers and categories"}{filters.favorites?" / Favorites":""}</Copy>
      {result.pages>1 && nav}
      {!result.total && <Copy>{pool.length?"No matches. Reset the filters or try another search.":"No products in this section. Check the database import."}</Copy>}
      <ProductGrid rows={result.items} compare={compare} favorites={favorites}
        open={row=>setOpened([row])}
        toggleCompare={id=>setCompare(ids=>toggleItem(ids,id,2))}
        toggleFavorite={id=>update(s=>({...s,settings:{...s.settings,favorites:toggleItem(s.settings.favorites??[],id)}}))}
        estimate={({details:p})=>calculator && p.type==="bank" && p.status==="active" &&
          p.baseRate!=null && balance!==null && taxRate!==null &&
          <Copy>{(p.minimumBalance!=null && balance<p.minimumBalance) || (p.balanceLimit!=null && balance>p.balanceLimit)
            ? "Outside the base tier. Check the balance rules."
            : "Estimated net annual interest "+money(annualInterest(balance,p.baseRate,taxRate).net)}</Copy>}/>
      {result.pages>1 && nav}
    </>}
    {opened.length>0 && <ProductDetails rows={opened} close={()=>setOpened([])}/>}
  </Page>;
}
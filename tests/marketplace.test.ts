import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { initialFilters, pageOf, toggleItem, feeGroup, stale } from "../src/domain/marketplace.ts";

const byIdentity = new Map();
for (const name of ["20261231","20261231-review"]) {
  const source = JSON.parse(readFileSync(new URL("../backend/FinPilot.Api/Catalog/"+name+".json",import.meta.url),"utf8"));
  for (const p of source) byIdentity.set([p.type,p.provider,p.name].join("|"),p);
}
const benefits = JSON.parse(readFileSync(new URL("../backend/FinPilot.Api/Catalog/20261231-benefits.json",import.meta.url),"utf8"));
for (const patch of benefits) Object.assign(byIdentity.get(["credit",patch.provider,patch.name].join("|")),patch.fields);
const snapshot = [...byIdentity.values()];
const rows = snapshot.map((details,i)=>({id:String(i),details}));
const cards = rows.filter(r=>r.details.type==="credit");
const savings = rows.filter(r=>r.details.type!=="credit");

test("all imported listings remain reachable across page boundaries",()=>{
  for(const tab of [cards,savings]){
    const first = pageOf(tab,initialFilters,[],1);
    const seen = Array.from({length:first.pages},(_,i)=>pageOf(tab,initialFilters,[],i+1).items).flat();
    assert.equal(seen.length,tab.length);
    assert.deepEqual(new Set(seen.map(r=>r.id)),new Set(tab.map(r=>r.id)));
    assert.equal(pageOf(tab,initialFilters,[],999).current,first.pages);
  }
  assert.equal(cards.length,202);
  assert.equal(savings.length,33);
  assert.equal(cards.filter(r=>r.details.status==="active").length,157);
});

test("marketplace filters distinguish unknown fees and exclude unavailable cards on request",()=>{
  const find = filters=>pageOf(cards,{...initialFilters,...filters},[],1);
  assert.equal(find({search:"eastwest platinum",category:"Cashback",fee:"Paid"}).total,1);
  assert.equal(find({search:" free+ BPI ",fee:"No annual fee"}).total,1);
  assert.equal(find({provider:"BPI",category:"Cashback",fee:"Paid"}).total,2);
  assert.equal(find({provider:"Security Bank",status:"active",search:"wave"}).total,0);
  assert.equal(find({provider:"RCBC",status:"discontinued"}).total,7);
  assert.equal(feeGroup({annualFee:null}),"Unknown");
  assert.equal(feeGroup({annualFee:0}),"No annual fee");
  assert.equal(stale({verified:"2026-01-01"},"2026-12-31"),true);
});

test("base rate sort keeps unknowns last in either direction",()=>{
  const values = [null,0,250,150].map((baseRate,i)=>({id:String(i),details:{name:"A",provider:"B",baseRate}}));
  for(const sort of ["Highest rate","Lowest rate"]){
    const result=pageOf(values,{...initialFilters,sort},[],1);
    assert.deepEqual(result.items.map(x=>x.details.baseRate),sort==="Highest rate"?[250,150,0,null]:[0,150,250,null]);
  }
});

test("comparison selections survive filtering and favorites preserve unrelated IDs",()=>{
  const ids=toggleItem([cards[0].id],cards.at(-1).id,2);
  assert.deepEqual(toggleItem(ids,"third",2),ids);
  assert.equal(pageOf(cards,{...initialFilters,favorites:true},ids,1).total,2);
  assert.deepEqual(toggleItem([...ids,"existing"],ids[0]),[ids[1],"existing"]);
});

test("sources and identity keys are present and unique",()=>{
  const keys=new Set();
  for(const p of snapshot){
    const key=[p.type,p.provider,p.name].join("|").toLowerCase().replace(/\s/g,"");
    assert.ok(!keys.has(key)); keys.add(key);
    assert.equal(new URL(p.source).protocol,"https:");
    if(p.status==="active") assert.ok(p.verified);
    if(p.promoRate!=null) assert.ok(p.promotion);
  }
});

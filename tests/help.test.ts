import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {articles,sections,findArticles} from "../src/help/manual.ts";
import {printHtml} from "../src/help/print.ts";
import "../scripts/manual.mjs";

test("Manual covers all topics, related reading and help buttons",()=>{
  const ids=new Set(articles.map(a=>a.id));
  assert.equal(ids.size,articles.length);
  assert.equal(new Set(articles.map(a=>a.group)).size,sections.length);
  for(const a of articles){
    assert.ok(a.related.length && a.related.every(id=>ids.has(id)&&id!==a.id));
    if(a.caption){
      const bytes=readFileSync(new URL("../docs/screenshots/"+a.id+".jpg",import.meta.url));
      assert.equal(bytes.readUInt16BE(0),0xffd8);
    }
  }
  for(const name of ["start","access","recovery","navigation","overview","accounts","cards","payments","interest","entries","transfers","bills","reports","strategy","goals","calendar","events","forecast","explore","rates","compare","preferences","alerts","export","security","problems","faq","glossary"])
    assert.ok(ids.has(name),name);
});

test("Help search combines terms in any order with a category",()=>{
  assert.ok(findArticles("  HISTORY  payment ",1).some(a=>a.id==="payments"));
  assert.deepEqual(findArticles("wallet",5),[]);
  assert.equal(findArticles("  ").length,articles.length);
  assert.ok(findArticles("statement").some(a=>a.id==="cards"));
  assert.equal(findArticles("zzzzzzzzzz").length,0);
  for (const [term,id] of [["logout","security"],["bookmarks","compare"],["FAQ","faq"],["credit cards","cards"],["withdrawals","transfers"]])
    assert.ok(findArticles(term).some(a=>a.id===id),term);
});

test("Print contents, figures and related links resolve",()=>{
  const shots=articles.filter(a=>a.caption);
  const html=printHtml(Object.fromEntries(shots.map(a=>[a.id,a.id+".jpg"])));
  assert.equal(shots.length,8);
  assert.equal(html.match(/<img /g)?.length,8);
  assert.equal(html.match(/<section /g)?.length,articles.length+1);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'));
  assert.ok(!html.includes("window.print()"));
});

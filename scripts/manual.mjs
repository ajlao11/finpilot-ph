import {readFileSync,writeFileSync} from "node:fs";
import {articles,sections,version,updated} from "../src/help/manual.ts";

const card=id=>articles.find(a=>a.id===id);
const link=(id,path="")=>"["+card(id).title+"]("+path+"#"+id+")";
const cover="# PUNDO\n\n**Grow at your own pace**\n\n";
const info="Version "+version+" · Last updated "+updated+"\n\n";
export const quick=cover+"## Quick start guide\n\n"+info+
  card("start").lines.join("\n\n")+"\n\n## Before you save\n\n"+
  "Type 1500.50 for ₱1,500.50. Use YYYY-MM-DD for dates. Never enter bank passwords, PINs or full card numbers.\n\n"+
  "Pay your provider outside PUNDO. A paid bill leaves account balances unchanged. A card payment reduces debt only.\n\n"+
  "Open Settings → Help & User Manual to search or print. On mobile use the gear.\n\n"+
  ["access","entries","payments","alerts","problems"].map(id=>"- "+link(id,"USER_MANUAL.md")).join("\n")+"\n";
export const manual=cover+"## User Manual\n\n"+info+
  "For print or PDF, open Help & User Manual in Settings or on the sign-in screen. The examples and screenshots use fictional records.\n\n"+
  "[Quick start guide](QUICK_START_GUIDE.md) · [Printable PDF](USER_MANUAL.pdf)\n\n## Table of contents\n\n"+
  sections.map((s,i)=>"### "+s+"\n\n"+articles.filter(a=>a.group===i).map(a=>"- "+link(a.id)).join("\n")).join("\n\n")+
  "\n\n"+articles.map((a,i)=>'<a id="'+a.id+'"></a>\n\n## '+(i+1)+". "+a.title+"\n\n"+
    a.lines.join("\n\n")+(a.caption?"\n\n!["+a.caption+"](screenshots/"+a.id+".jpg)\n\n*"+a.caption+"*":"")+
    "\n\n**Related articles** · "+a.related.map(id=>link(id)).join(" · ")+" · [Contents](#table-of-contents)").join("\n\n")+"\n";

export const files={"USER_MANUAL.md":manual,"QUICK_START_GUIDE.md":quick};
for (const [name,value] of Object.entries(files)){
  const file=new URL("../docs/"+name,import.meta.url);
  if(process.argv.includes("--write")) writeFileSync(file,value);
  else if(readFileSync(file,"utf8").replaceAll("\r\n","\n")!==value)
    throw Error("Manual out of date. Run npm run docs:manual");
}

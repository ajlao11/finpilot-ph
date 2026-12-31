// Optional local headless Edge check. Invoked by the isolated PostgreSQL smoke harness only.
import { createServer } from "node:http";
import { request } from "node:http";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";

export async function webSmoke(base, manualOnly=false) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw Error("Loopback only");
  const profile = mkdtempSync(tmpdir()+"/finpilot-edge-");
  const server = createServer((req,res)=>{
    const path=req.url;
    if(path.startsWith("/api/")){
      if(manualOnly){res.writeHead(401).end();return;}
      const target=request(base+path,{method:req.method,headers:req.headers},reply=>{
        res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);
      });
      target.on("error",()=>res.writeHead(502).end());
      req.pipe(target);return;
    }
    const font=/^\/assets\/[a-zA-Z0-9_@/-]+\.[a-f0-9]+\.ttf$/.test(path.replaceAll("%40","@"));
    const logo=/^\/assets\/assets\/providers\/[a-z-]+\.[a-f0-9]+\.png$/.test(path);
    const shot=/^\/assets\/docs\/screenshots\/[a-z]+\.[a-f0-9]+\.jpg$/.test(path);
    if(!shot && !logo && !font && !/^\/_expo\/[a-zA-Z0-9_/-]+\.js$/.test(path) && path!=="/"){
      res.writeHead(404).end();return;
    }
    try {
      res.setHeader("Content-Type",shot?"image/jpeg":logo?"image/png":font?"font/ttf":path==="/"?"text/html":"text/javascript");
      res.end(readFileSync(new URL("../dist"+(path==="/"?"/index.html":path),import.meta.url)));
    } catch {res.writeHead(404).end();}
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  const edge=spawn(process.env.FINPILOT_EDGE,["--headless","--no-first-run","--disable-background-networking",
    "--user-data-dir="+profile,"--remote-debugging-pipe","about:blank"],{windowsHide:true,stdio:["ignore","ignore","ignore","pipe","pipe"]});
  let serial=0, buffer="";
  const calls = new Map();
  edge.stdio[4].setEncoding("utf8");
  edge.stdio[4].on("data",chunk=>{
    buffer+=chunk;
    while(buffer.includes("\0")){
      const pos=buffer.indexOf("\0");
      const msg=JSON.parse(buffer.slice(0,pos));buffer=buffer.slice(pos+1);
      if(calls.has(msg.id)){calls.get(msg.id)(msg);calls.delete(msg.id);}
    }
  });
  const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
    const id=++serial;
    const timer=setTimeout(()=>reject(Error(method+" timeout")),45000);
    calls.set(id,msg=>{clearTimeout(timer);if(msg.error)reject(Error(method));else resolve(msg.result);});
    edge.stdio[3].write(JSON.stringify({method,params,id,sessionId})+"\0");
  });
  try {
    const {targetId}=await send("Target.createTarget",{url:"about:blank"});
    const {sessionId}=await send("Target.attachToTarget",{targetId,flatten:true});
    const viewport=width=>send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false},sessionId);
    await viewport(1366);
    await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:"light"}]},sessionId);
    await send("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"},sessionId);
    const evaluate=async expression=>(await send("Runtime.evaluate",{expression,userGesture:true,awaitPromise:true,returnByValue:true},sessionId)).result.value;
    for(let i=0;i<80 && !await evaluate('document.querySelector("input")!==null');i++)
      await new Promise(resolve=>setTimeout(resolve,100));
    const check=async (fn,name)=>{
      for(let i=0;i<60;i++){
        if(await evaluate("("+fn.toString()+")()"))return;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      throw Error("Browser stage "+name);
    };
    await check(()=>getComputedStyle(document.querySelector('[data-testid="authentication"]')).backgroundColor==="rgb(245, 249, 252)","light background");
    await check(()=>Array.from(document.fonts).some(f=>f.family.includes("Inter")&&f.status==="loaded"),"Inter");
    const {testHelp}=await import("./help-browser.mjs");
    await testHelp({send,sessionId,evaluate,viewport,check,mobile:false});
    if(manualOnly)return;
    const stage=await evaluate("("+scenario.toString()+")()");
    if(stage!=="ok") throw Error("Browser stage "+stage);
    for(const [width,columns] of [[1500,4],[1200,3],[760,2],[390,1]]){
      await viewport(width);
      await check(()=>window.innerWidth>0,"resize");
      for(let i=0;i<60;i++){
        if(await evaluate("("+alignedCards.toString()+")("+width+","+columns+")"))break;
        if(i===59)throw Error("Browser stage card alignment "+width+" "+await evaluate(
          `JSON.stringify(Array.from(document.querySelectorAll('[data-testid^="listing-"]')).map(c=>[c.offsetLeft,c.firstElementChild.offsetHeight,c.querySelector('[data-testid="product-term"]').getBoundingClientRect().top-c.getBoundingClientRect().top]))`));
        await new Promise(resolve=>setTimeout(resolve,100));
      }
    }
    await viewport(1366);
    await check(()=>document.body.innerText.includes("Settings"),"desktop navigation");
    await evaluate(`Array.from(document.querySelectorAll('[role="link"]')).find(e=>e.innerText.includes("Settings")).click()`);
    await check(()=>document.body.innerText.includes("Appearance"),"settings");
    await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(e=>e.innerText.toLowerCase()==="dark").click()`);
    const dark=()=>getComputedStyle(document.querySelector('[data-testid="workspace"]')).backgroundColor==="rgb(11, 19, 32)";
    await check(dark,"dark mode");
    await check(async ()=>(await (await fetch("/api/v1/settings")).json()).data.theme==="dark","saved preference");
    await send("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"},sessionId);
    await check(()=>document.body.innerText.includes("Welcome to PUNDO"),"restore session");
    await check(dark,"restored theme");
    await evaluate(`Array.from(document.querySelectorAll('[role="link"]')).find(e=>e.innerText.includes("Calendar")).click()`);
    await check(()=>{
      const month=document.querySelector('[data-testid="month-column"]').getBoundingClientRect();
      const agenda=document.querySelector('[data-testid="agenda-column"]').getBoundingClientRect();
      return month.right<=agenda.left&&month.top===agenda.top;
    },"desktop columns");
    await viewport(390);
    await check(()=>{
      const month=document.querySelector('[data-testid="month-column"]').getBoundingClientRect();
      const agenda=document.querySelector('[data-testid="agenda-column"]').getBoundingClientRect();
      return month.bottom<=agenda.top&&month.left===agenda.left&&agenda.right<=390;
    },"mobile stack");
    await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(e=>e.innerText==="Add event").click()`);
    await check(()=>document.querySelector('input[aria-label="Description"]')!==null,"event editor");
    await testHelp({send,sessionId,evaluate,viewport,check,mobile:true});
    if(process.env.PUNDO_GUIDE_SHOTS==="1"){
      const {captureGuide}=await import("./manual-smoke.mjs");
      await captureGuide({send,sessionId,evaluate,viewport,check,root:"http://127.0.0.1:"+server.address().port+"/"});
    }
  } finally {
    server.close();server.closeAllConnections();
    await send("Browser.close").catch(()=>edge.kill());
  }
}
async function scenario(){
  const delay=()=>new Promise(r=>setTimeout(r,100));
  const wait=async text=>{
    for(let i=0;i<35;i++){if(document.body.innerText.includes(text))return true;await delay();}
    return false;
  };
  if(!await wait("Sign in"))return "login screen";
  for(const [mode,count] of [["Create account",3],["Request reset code",1],["Reset password",4],["Resend verification",1],["Sign in",2]]){
    Array.from(document.querySelectorAll('[role="button"]')).find(e=>e.innerText===mode).click();
    await delay();
    if(document.querySelectorAll("input").length!==count)return mode;
  }
  const email=crypto.randomUUID()+"@example.org",password=crypto.randomUUID()+"Za1!";
  const reg=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json","X-FinPilot":"1"},body:JSON.stringify({email,password})});
  if(!reg.ok)return "registration";
  for(const [label,value] of [["Email",email],["Password",password]]){
    const field=document.querySelector('input[aria-label="'+label+'"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,value);
    field.dispatchEvent(new Event("input",{bubbles:true}));
  }
  await delay();
  Array.from(document.querySelectorAll('[role="button"]')).find(e=>e.innerText==="Sign in").click();
  if(!await wait("Welcome to PUNDO"))return "overview";
  Array.from(document.querySelectorAll('[role="link"]')).find(e=>e.innerText.includes("Calendar")).click();
  if(!await wait("Monthly cash scenario"))return "calendar";
  Array.from(document.querySelectorAll('[role="link"]')).find(e=>e.innerText.includes("Explore")).click();
  const products=await (await fetch("/api/v1/products")).json();
  const buttons=label=>Array.from(document.querySelectorAll('[role="button"]'))
    .filter(e=>e.innerText.toLowerCase()===label.toLowerCase());
  const click=async(label,index=0)=>{
    const button=buttons(label)[index];
    if(!button) throw Error("Missing "+label);
    button.click(); await delay();
  };
  const ids=()=>Array.from(document.querySelectorAll('[data-testid^="listing-"]'))
    .map(e=>e.getAttribute("data-testid").slice(8));
  async function verifyPages(cards) {
    const expected=products.filter(p=>(p.type==="credit")===cards);
    if(!await wait(expected.length+" of "+expected.length+" products"))return "catalog count";
    const seen=[];
    for(let i=1;i<=Math.ceil(expected.length/12);i++){
      if(i>1)await click("Next");
      if(!await wait("Page "+i+" of "))return "page "+i;
      const count=Math.min(12,expected.length-seen.length);
      for(let retry=0;retry<35&&ids().length!==count;retry++)await delay();
      if(ids().length!==count)return "page "+i+" expected "+count+" got "+ids().length;
      for(const id of ids()){
        const product=products.find(p=>p.id===id);
        const card=document.querySelector('[data-testid="listing-'+id+'"]');
        if(product.details.imageUrl){
          const ready=()=>card.querySelector('[data-testid="artwork-ready"]');
          for(let retry=0;retry<40&&!ready();retry++)await delay();
          if(!ready() || ready().getBoundingClientRect().width===0 || getComputedStyle(ready()).opacity==="0" ||
            card.querySelector('[data-testid="product-placeholder"]'))return "image "+product.provider;
        }else if(!card.querySelector('[data-testid="product-placeholder"]'))return "absent fallback";
      }
      seen.push(...ids());
    }
    if(seen.length!==expected.length||expected.some(p=>!seen.includes(p.id)))return "missing listing";
  }
  let step="cards";
  try {
    let issue=await verifyPages(true);
    if(issue)return issue;
    step="provider";
    await click("Filters"); await click("BPI");
    if(ids().length!==12)return "bank filter";
    await click("No annual fee");
    if(ids().length!==1||!await wait("Free+ Card"))return "fee filter";
    step="bookmark";
    const saved=ids()[0];
    await click("Favorite");
    if(!await wait("Unfavorite"))return "bookmark save";
    const settings=await (await fetch("/api/v1/settings")).json();
    if(!settings.data.favorites.includes(saved))return "bookmark persistence";
    await click("Reset"); await click("Favorites");
    if(ids().length!==1||ids()[0]!==saved)return "bookmark filter";
    await click("Show all");
    step="compare";
    await click("Compare"); await click("Compare"); await click("Compare products");
    if(!await wait("Product comparison")||!await wait("Principal annual fee"))return "comparison";
    await click("Close");
    await click("Details");
    if(!await wait("Product details"))return "details";
    await click("Close");
    step="savings";
    await click("Savings/Wallets");
    issue=await verifyPages(false);
    if(issue)return issue;
    await click("Highest rate");
    const highest=Math.max(...products.map(p=>p.details.baseRate??-1));
    if(products.find(p=>p.id===ids()[0]).details.baseRate!==highest)return "rate sort";
    return "ok";
  } catch {return step;}
}

function alignedCards(width,columns){
  const cards=Array.from(document.querySelectorAll('[data-testid^="listing-"]'));
  if(innerWidth!==width || cards.length<columns || new Set(cards.map(c=>c.offsetLeft)).size!==columns)return false;
  const positions=cards.map(card=>{
    const box=card.firstElementChild.getBoundingClientRect();
    const frame=card.querySelector('[data-testid="product-frame"]').getBoundingClientRect();
    const term=card.querySelector('[data-testid="product-term"]').getBoundingClientRect();
    const details=card.querySelector('[role="button"]').getBoundingClientRect();
    return [box.height,term.top-box.top,details.top-box.top,frame.width,frame.height];
  });
  return positions.every(row=>Math.abs(row[3]/row[4]-1.586)<0.02 &&
    row.every((n,i)=>n>0 && Math.abs(n-positions[0][i])<1.1));
}

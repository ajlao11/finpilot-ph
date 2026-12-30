// Optional local headless Edge check. Invoked by the isolated PostgreSQL smoke harness only.
import { createServer } from "node:http";
import { request } from "node:http";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";

export async function webSmoke(base) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw Error("Loopback only");
  const profile = mkdtempSync(tmpdir()+"/finpilot-edge-");
  const server = createServer((req,res)=>{
    const path=req.url;
    if(path.startsWith("/api/")){
      const target=request(base+path,{method:req.method,headers:req.headers},reply=>{
        res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);
      });
      target.on("error",()=>res.writeHead(502).end());
      req.pipe(target);return;
    }
    if(!/^\/_expo\/[a-zA-Z0-9_/-]+\.js$/.test(path) && path!=="/"){
      res.writeHead(404).end();return;
    }
    try {
      res.setHeader("Content-Type",path==="/"?"text/html":"text/javascript");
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
    const timer=setTimeout(()=>reject(Error(method+" timeout")),20000);
    calls.set(id,msg=>{clearTimeout(timer);if(msg.error)reject(Error(method));else resolve(msg.result);});
    edge.stdio[3].write(JSON.stringify({method,params,id,sessionId})+"\0");
  });
  try {
    const {targetId}=await send("Target.createTarget",{url:"about:blank"});
    const {sessionId}=await send("Target.attachToTarget",{targetId,flatten:true});
    await send("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"},sessionId);
    const evaluate=async expression=>(await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true},sessionId)).result.value;
    for(let i=0;i<80 && !await evaluate('document.querySelector("input")!==null');i++)
      await new Promise(resolve=>setTimeout(resolve,100));
    const stage=await evaluate("("+scenario.toString()+")()");
    if(stage!=="ok") throw Error("Browser stage "+stage);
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
  if(!await wait("Welcome to FinPilot PH"))return "overview";
  Array.from(document.querySelectorAll('[role="link"]')).find(e=>e.innerText.includes("Calendar")).click();
  return await wait("Monthly cash scenario")?"ok":"calendar";
}

import {mkdirSync,writeFileSync} from "node:fs";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Only called from the isolated loopback Edge test after a new synthetic login.
async function seedGuide(){
  const owner=await (await fetch("/api/auth/me")).json();
  if(!owner.email?.endsWith("@example.org"))return "demo owner";
  const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
  const settings=await (await fetch("/api/v1/settings")).json();
  const entries=[
    ["accounts",{name:"Daily savings",institution:"Example Bank",type:"bank",balance:800000,annualRate:400,taxRate:2000}],
    ["accounts",{name:"Everyday card",institution:"Example Bank",type:"credit",balance:200000,limit:1000000,
      monthlyRate:200,minimumDue:30000,cutoffDay:12,dueDay:25,statementBalance:180000,payments:[]}],
    ["goals",{name:"Emergency fund",target:3000000,saved:600000,monthlyContribution:200000,annualNetRate:0,contributionStart:today}],
    ["bills",{name:"Home internet",amount:150000,dueDay:15,start:today.slice(0,7)+"-15",paidMonths:[],category:"Internet",monthly:true}],
    ["expenses",{name:"Lunch",amount:15000,date:today,category:"Dining",kind:"expense"}],
    ["expenses",{name:"Salary",amount:2500000,date:today,category:"Salary",kind:"income"}],
    ["settings?version="+settings.version,{...settings.data,theme:"light",monthlyDebtBudget:100000,monthlyIncome:2500000}]
  ];
  for(const [path,item] of entries){
    const res=await fetch("/api/v1/"+path,{method:path.startsWith("settings")?"PUT":"POST",
      headers:{"X-FinPilot":"1","X-FinPilot-User":owner.id,"Content-Type":"application/json"},body:JSON.stringify(item)});
    if(!res.ok)return path+" "+res.status;
  }
  return "ok";
}

export async function captureGuide({send,sessionId,evaluate,viewport,check,root}){
  const stage=await evaluate("("+seedGuide.toString()+")()");
  if(stage!=="ok")throw Error("Browser stage manual data "+stage);
  await viewport(1280);
  await send("Page.navigate",{url:root},sessionId);
  await sleep(750);
  await check(()=>document.body.innerText.includes("Emergency fund"),"manual overview");
  const dir=new URL("../docs/screenshots/",import.meta.url);
  mkdirSync(dir,{recursive:true});
  for(const [id,nav,marker] of [
    ["overview","Overview","Tracked net worth"],["accounts","Accounts","Everyday card"],
    ["cards","+ Add account","Credit limit"],["entries","Bills","Home internet"],
    ["strategy","Strategy","Repayment assumptions"],["goals","Savings","Emergency fund"],
    ["calendar","Calendar","Monthly cash scenario"],["explore","Explore","Page 1 of"]
  ]){
    if(id!=="overview")await evaluate(`Array.from(document.querySelectorAll('[role="${id==="cards"?"button":"link"}"]')).find(e=>e.innerText.includes(${JSON.stringify(nav)})).click()`);
    for(let n=0;n<60 && !await evaluate(`document.body.innerText.includes(${JSON.stringify(marker)})`);n++)await sleep(100);
    await sleep(750);
    if(!await evaluate(`document.body.innerText.includes(${JSON.stringify(marker)}) &&
      !document.body.innerText.includes("@") && !document.querySelector('input[type="password"]')`))
      throw Error("Browser stage unsafe or missing screenshot "+id);
    const {data}=await send("Page.captureScreenshot",{format:"jpeg",quality:92},sessionId);
    writeFileSync(new URL(id+".jpg",dir),Buffer.from(data,"base64"));
  }
}

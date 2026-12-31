import {writeFileSync} from "node:fs";
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export async function testHelp({send,sessionId,evaluate,viewport,check,mobile}){
  const press=async title=>{
    const ok=await evaluate(`(()=>{
      const root=document.querySelector('[data-testid="help-center"]')||document;
      const el=Array.from(root.querySelectorAll('[role="button"]')).find(e=>e.innerText===${JSON.stringify(title)});
      if(!el)return false;
      el.click();return true;
    })()`);
    if(!ok)throw Error("Browser stage help button "+title);
    await pause(250);
  };
  if(mobile){
    await press("How remaining cash is estimated");
    await check(()=>document.querySelector('[data-testid="help-center"]')?.innerText.includes("Read the monthly cash scenario"),"contextual help");
    await press("Close");
    await check(()=>document.querySelector('input[aria-label="Description"]')!==null,"return to event form");
    await evaluate("document.querySelector('[aria-label=\"Open settings\"]').click()");
    await check(()=>document.body.innerText.includes("Appearance"),"mobile settings");
  }
  await press("Help & User Manual");
  await check(()=>document.querySelector('[aria-label="Search help"]')!=null,"search label");
  if(mobile){
    await check(()=>{
      const panel=document.querySelector('[data-testid="help-center"]');
      return getComputedStyle(panel).backgroundColor==="rgb(11, 19, 32)" &&
        Array.from(panel.querySelectorAll('[role="button"],input')).every(el=>{
          const rect=el.getBoundingClientRect();
          return rect.left>=0 && rect.right<=innerWidth+1;
        });
    },"mobile dark help controls");
  }
  async function input(value){
    await evaluate(`(()=>{
      const field=document.querySelector('[aria-label="Search help"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,${JSON.stringify(value)});
      field.dispatchEvent(new Event("input",{bubbles:true}));
    })()`);
    await pause(250);
  }
  await check(()=>{
    const root=document.querySelector('[data-testid="help-center"]');
    return Array.from(root.querySelectorAll('[role="button"]')).every(el=>el.tabIndex>=0 && el.innerText.trim());
  },"keyboard and accessible control labels");
  await press("Explore");
  await check(()=>document.querySelector('[data-testid="help-center"]').innerText.includes("3 articles"),"topic filter");
  await press("Clear search");
  await input("qqqqzzzz");
  await check(()=>document.body.innerText.includes("No matches"),"empty search");
  await press("Clear search");
  await input("PAYMENT history");
  await press("Record a card payment and check history");
  await press("Set up a credit card and its billing cycle");
  await check(()=>document.body.innerText.includes("SOA")&&
    document.querySelector('[data-testid="help-center"] img')?.naturalWidth>0,"linked illustrated article");
  await press("Contents");
  await press("Clear search");
  if(!mobile){
    await press("Print or save PDF");
    let tab;
    for(let i=0;i<40&&!tab;i++){
      tab=(await send("Target.getTargets")).targetInfos.find(t=>t.type==="page"&&t.url.startsWith("blob:"));
      if(!tab)await pause(100);
    }
    if(!tab)throw Error("Browser stage print tab");
    const printSession=(await send("Target.attachToTarget",{targetId:tab.targetId,flatten:true})).sessionId;
    await send("Emulation.setEmulatedMedia",{media:"print"},printSession);
    const {result}=await send("Runtime.evaluate",{expression:`(async()=>{
      const images=Array.from(document.images);
      await Promise.all(images.map(i=>i.decode()));
      return images.length===8 && document.querySelectorAll('section').length===29 &&
        Array.from(document.links).every(a=>document.getElementById(a.hash.slice(1))) &&
        Array.from(document.querySelectorAll('section,nav')).every(s=>s.scrollWidth<=s.clientWidth+1);
    })()`,awaitPromise:true,returnByValue:true},printSession);
    if(!result.value)throw Error("Browser stage print illustrations or links");
    const {data}=await send("Page.printToPDF",{preferCSSPageSize:true,printBackground:true,
      generateTaggedPDF:true,generateDocumentOutline:true},printSession);
    const pdf=Buffer.from(data,"base64");
    const pages=pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
    if(process.env.PUNDO_GUIDE_PDF==="1")writeFileSync(new URL("../docs/USER_MANUAL.pdf",import.meta.url),pdf);
    if(pages!==30)throw Error("Browser stage printed pages "+pages);
    await send("Target.closeTarget",{targetId:tab.targetId});
    await send("Page.bringToFront",{},sessionId);
  }
  await press("Close");
  await check(()=>!document.querySelector('[data-testid="help-center"]'),"closed help");
}

import test from "node:test";
import assert from "node:assert/strict";
import {light,dark,resolveTheme,brand} from "../src/ui/tokens.ts";
import {readFileSync} from "node:fs";

function luminance(hex:string) {
  const channels=hex.slice(1).match(/../g)!.map(x=>parseInt(x,16)/255)
    .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
}
function contrast(a:string,b:string,min=4.5) {
  const [low,high]=[luminance(a),luminance(b)].sort((x,y)=>x-y);
  assert.ok((high+0.05)/(low+0.05)>=min,a+" on "+b);
}
test("PUNDO display name preserves application identifiers",()=>{
  const {expo}=JSON.parse(readFileSync(new URL("../app.json",import.meta.url),"utf8"));
  assert.equal(expo.name,brand.name);
  assert.equal(expo.slug,"finpilot-ph");
  assert.equal(expo.scheme,"finpilot");
  assert.equal(expo.android.package,"com.finpilotph.app");
  assert.equal(expo.ios.bundleIdentifier,"com.finpilotph.app");
});
test("saved appearance overrides device preference",()=>{
  assert.equal(resolveTheme("system","dark"),dark);
  assert.equal(resolveTheme("system",null),light);
  assert.equal(resolveTheme("dark","light").bg,"#0B1320");
  assert.equal(resolveTheme("light","dark").bg,"#F5F9FC");
  assert.equal(light.panel,"#FFFFFF");
  assert.equal(light.navSelected,"#E6FFFA");
});
for(const t of [light,dark]) test((t.dark?"dark":"light")+" text, controls and chart contrast",()=>{
  for(const bg of [t.bg,t.panel,t.input,t.subtle]){
    for(const ink of [t.text,t.muted,t.primary,t.positive,t.warn,t.danger])contrast(ink,bg);
  }
  for(const bg of [t.primary,t.hover,t.pressed])contrast(t.onPrimary,bg);
  for(const bg of [t.nav,t.navHover,t.navPressed])contrast(t.navText,bg);
  contrast(t.navSelectedText,t.navSelected);
  contrast(t.disabledText,t.disabled);
  contrast(t.outline,t.input,3);
  contrast(t.focus,t.panel,3);
  for(const ink of [t.chart.income,t.chart.spending,t.chart.fill,t.warn])contrast(ink,t.chart.track,3);
  for(const ink of Object.values(t.events))contrast(ink,t.panel,3);
});

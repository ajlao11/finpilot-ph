import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../data/auth";
import { useFinance } from "../data/store";
import { forecast, type Occurrence } from "../domain/calendar";
import { accountTotals } from "../domain/finance";
import { billDate, currentMonth, dateValid, localDate, money, moneyInput, parseMoney, shiftMonth } from "../domain/money";
import { Button, Choices, Copy, Field, Heading, Page, Panel, Row } from "../ui/components";
import { useTheme } from "../ui/theme";

const categories = ["income","subscription","fee","saving","custom"] as const;
const filters = ["all","bill","cutoff","payment",...categories] as const;
const colors = ["#208977","#b9741c","#9f62bb","#3782c3","#b35475","#74852a","#298d99","#92765b"];
const blank = {name:"",start:"",category:"custom",repeat:"once",amount:""};
type EventRow = {id:string; version:number; data:Omit<typeof blank,"amount"> & {amount:number|null}};

export default function Calendar() {
  const {client} = useAuth();
  const {data,update} = useFinance();
  const t = useTheme();
  const [month,setMonth] = useState(currentMonth());
  const [day,setDay] = useState("");
  const [filter,setFilter] = useState<string>("all");
  const [events,setEvents] = useState<Occurrence[]>();
  const [failed,setFailed] = useState(false);
  const [revision,reload] = useState(0);
  const [form,setForm] = useState({...blank,start:localDate()});
  const [editing,setEditing] = useState<EventRow>();
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [confirm,setConfirm] = useState(false);
  const end = billDate(month,31);
  useEffect(()=>{
    let active = true;
    setFailed(false);
    setEvents(undefined);
    client.api<Occurrence[]>("v1/calendar?from="+month+"-01&to="+end)
      .then(rows=>{if(active) setEvents(rows);})
      .catch(()=>{if(active) setFailed(true);});
    return ()=>{active=false;};
  },[client,data,revision,month,end]);
  function move(next:string, selected="") {
    if(next!==month) setEvents(undefined);
    setMonth(next); setDay(selected);
  }
  function reset(start:string) {
    setEditing(undefined); setForm({...blank,start}); setConfirm(false); setNotice("");
  }
  async function edit(id:string) {
    setBusy(true);
    try {
      const row = await client.api<EventRow>("v1/events/"+id);
      setEditing(row); setConfirm(false); setNotice("");
      setForm({...row.data,amount:row.data.amount===null?"":moneyInput(row.data.amount)});
    } catch { setNotice("Could not load reminder. Refresh the agenda."); }
    finally { setBusy(false); }
  }
  async function save(remove=false) {
    const amount = form.amount ? parseMoney(form.amount) : null;
    if (!remove && (!form.name.trim() || !dateValid(form.start) || (form.amount && amount===null)))
      return setNotice("Check the name, date and amount.");
    if(remove && !confirm) return setConfirm(true);
    setBusy(true);
    try {
      await client.api("v1/events"+(editing?"/"+editing.id+"?version="+editing.version:""),
        remove?"DELETE":editing?"PUT":"POST",remove?undefined:{...form,amount});
      if(!remove) move(form.start.slice(0,7),form.start);
      setFilter("all"); reset(localDate()); reload(n=>n+1);
    } catch { setNotice("Could not confirm the change. Refresh and check before retrying."); }
    finally { setBusy(false); }
  }
  const matching = events?.filter(e=>filter==="all"||filter===e.category) ?? [];
  const agenda = matching.filter(e=>!day||e.date===day);
  const offset = new Date(month+"-01T00:00:00Z").getUTCDay();
  const cash = accountTotals(data.accounts).liquid;
  const plan = forecast(cash,events??[]);
  return <Page title="Calendar" subtitle="Manila dates · Check estimated card dates and minimums against your statement.">
    <Panel>
      <Heading>{month}</Heading>
      <Row>
        <Button title="Previous" variant="secondary" onPress={()=>move(shiftMonth(month,-1))}/>
        <Button title="Today" onPress={()=>move(currentMonth(),localDate())}/>
        <Button title="Next" variant="secondary" onPress={()=>move(shiftMonth(month,1))}/>
      </Row>
      <Choices values={filters} value={filter} onChange={setFilter}/>
      <View style={{flexDirection:"row",flexWrap:"wrap"}}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=><Text key={d} style={{width:"14.28%",textAlign:"center",color:t.muted}}>{d}</Text>)}
        {Array.from({length:offset+Number(end.slice(-2))},(_,i)=>{
          if(i<offset) return <View key={i} style={{width:"14.28%"}}/>;
          const date=billDate(month,i-offset+1);
          const list=matching.filter(e=>e.date===date);
          return <Pressable key={i} accessibilityRole="button" accessibilityLabel={date+", "+list.length+" events"}
            accessibilityState={{selected:date===day}} onPress={()=>setDay(date)}
            style={{width:"14.28%",height:46,alignItems:"center",justifyContent:"center",backgroundColor:day===date?t.subtle:t.panel}}>
            <Text style={{color:date===localDate()?t.accent:t.text,fontWeight:"600"}}>{i-offset+1}</Text>
            <View style={{flexDirection:"row",height:7,gap:2}}>
              {list.slice(0,3).map((e,j)=><View key={j} style={{width:6,height:6,borderRadius:3,backgroundColor:colors[filters.indexOf(e.category as typeof filters[number])-1]}}/>)}
            </View>
          </Pressable>;
        })}
      </View>
      <Button variant="secondary" title="Full month agenda" onPress={()=>setDay("")}/>
    </Panel>
    {failed ? <Button title="Calendar unavailable · Retry" onPress={()=>reload(n=>n+1)}/> : !events ? <Copy>Loading events...</Copy> : <>
      <Panel>
        <Heading>{day||"Month agenda"} · {agenda.length}</Heading>
        {!agenda.length && <Copy>No matching events.</Copy>}
        {agenda.map(e=><View key={e.id+e.date+e.category} style={{gap:6}}>
          <Copy>{e.date} · {e.category} · {e.status}</Copy>
          <Heading>{e.name} {e.amount!==null?money(e.amount):e.category==="payment"?"Minimum unknown":""}</Heading>
          {e.source==="bills" && e.status!=="paid" && <Button title="Mark paid" onPress={()=>update(s=>({...s,bills:s.bills.map(b=>b.id===e.id&&!b.paidMonths.includes(month)?{...b,paidMonths:[...b.paidMonths,month]}:b)}))}/>}
          {e.source==="events"?<Button disabled={busy} title="Edit series below" onPress={()=>edit(e.id)}/>:
            <Button variant="secondary" title={"Open "+e.source} onPress={()=>router.navigate(e.source==="accounts"?"/accounts":e.source==="goals"?"/savings":"/bills")}/>}
        </View>)}
      </Panel>
      <Panel>
        <Heading>Monthly cash scenario</Heading>
        <Copy>Current cash {money(cash)} · Planned income {money(plan.income)} · Payments {money(plan.payments)} · Savings {money(plan.savings)}</Copy>
        <Heading>Remaining {money(plan.remaining)}</Heading>
        <Copy>Uses today's balance for this month in isolation. Assumes all plans are outstanding. Excludes paid bills, custom reminders and {plan.unknown} unknown amounts. Set contribution dates in Savings. Add income plans manually.</Copy>
      </Panel>
    </>}
    <Panel>
      <Heading>{editing?"Edit entire series":"Add a reminder"}</Heading>
      <Field label="Description" value={form.name} maxLength={80} onChangeText={name=>setForm({...form,name})}/>
      <Field label="First date (YYYY-MM-DD)" value={form.start} onChangeText={start=>setForm({...form,start})}/>
      <Field label="Amount (PHP, optional)" keyboardType="decimal-pad" value={form.amount} onChangeText={amount=>setForm({...form,amount})}/>
      <Choices values={categories} value={form.category} onChange={category=>setForm({...form,category})}/>
      <Choices values={["once","monthly","yearly"]} value={form.repeat} onChange={repeat=>setForm({...form,repeat})}/>
      {!!notice && <Copy>{notice}</Copy>}
      <Button disabled={busy} title="Save reminder" onPress={()=>save()}/>
      {editing && <Button disabled={busy} title={confirm?"Confirm removal of entire series":"Remove series"} variant="danger" onPress={()=>save(true)}/>}
      <Button disabled={busy} title="Reset to selected date" variant="secondary" onPress={()=>reset(day||month+"-01")}/>
    </Panel>
  </Page>;
}

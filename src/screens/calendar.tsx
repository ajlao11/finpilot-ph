import { HelpButton } from "../ui/help";
import { useEffect, useState } from "react";
import Feather from "@expo/vector-icons/Feather";
import { spacing } from "../ui/tokens";
import { Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../data/auth";
import { useFinance } from "../data/store";
import { forecast, type Occurrence } from "../domain/calendar";
import { accountTotals } from "../domain/finance";
import { billDate, currentMonth, dateValid, localDate, money, moneyInput, parseMoney, shiftMonth } from "../domain/money";
import { Button, Control, DataTable, ErrorText, Label, Choices, Copy, Field, Heading, Page, Panel, Row } from "../ui/components";
import { useTheme } from "../ui/theme";

const categories = ["income","subscription","fee","saving","custom"] as const;
const filters = ["all","bill","cutoff","payment",...categories] as const;
const blank = {name:"",start:"",category:"custom",repeat:"once",amount:""};
type EventRow = {id:string; version:number; data:Omit<typeof blank,"amount"> & {amount:number|null}};

export default function Calendar() {
  const {client} = useAuth();
  const {data,update} = useFinance();
  const t = useTheme();
  const [month,setMonth] = useState(currentMonth());
  const [day,setDay] = useState(localDate());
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
      setFilter("all"); reset(localDate()); setEditorOpen(false); reload(n=>n+1);
    } catch { setNotice("Could not confirm the change. Refresh and check before retrying."); }
    finally { setBusy(false); }
  }
  const matching = events?.filter(e=>filter==="all"||filter===e.category) ?? [];
  const agenda = matching.filter(e=>!day||e.date===day);
  const offset = new Date(month+"-01T00:00:00Z").getUTCDay();
  const cash = accountTotals(data.accounts).liquid;
  const plan = forecast(cash,events??[]);
  const wide = useWindowDimensions().width >= 1000;
  const [editorOpen,setEditorOpen] = useState(false);
  const title = (date:string,options:Intl.DateTimeFormatOptions) =>
    new Date(date+"T00:00:00Z").toLocaleDateString("en-PH",{...options,timeZone:"UTC"});
  const upcoming = matching.filter(e=>e.date>=localDate() && e.date!==day && e.status!=="paid");
  const payments = upcoming.filter(e=>["bill","payment","fee","subscription"].includes(e.category));
  const activities = upcoming.filter(e=>!payments.includes(e));
  const showEvent = (e:Occurrence) => <View key={e.id+e.date+e.category}
    style={{gap:spacing.sm,borderTopWidth:1,borderTopColor:t.border,paddingTop:spacing.md}}>
    <Row>
      <Text style={{...t.font.medium,color:t.text,flexShrink:1}}>{e.name}</Text>
      <Label>{e.amount!==null?money(e.amount):e.category==="payment"?"Minimum unknown":""}</Label>
    </Row>
    <Copy color={e.status==="overdue"?t.danger:t.muted}>{e.date} / {e.category} / {e.status}</Copy>
    <Row>
      {e.source==="bills" && e.status!=="paid" && <Button title="Mark paid" onPress={()=>update(s=>({...s,bills:s.bills.map(b=>b.id===e.id&&!b.paidMonths.includes(month)?{...b,paidMonths:[...b.paidMonths,month]}:b)}))}/>}
      {e.source==="events"?<Button disabled={busy} variant="secondary" title="Edit series" onPress={()=>{setEditorOpen(true);edit(e.id);}}/>:
        <Button variant="secondary" title={"Open "+e.source} onPress={()=>router.navigate(e.source==="accounts"?"/accounts":e.source==="goals"?"/savings":"/bills")}/>}
    </Row>
  </View>;
  const selectDate = (date:string) => {
    setDay(date);
    if (!editing) setForm(old=>({...old,start:date}));
  };
  return <Page title="Calendar" subtitle="Manila dates. Check estimated card dates and minimums against your statement.">
    <View style={{flexDirection:wide?"row":"column",gap:spacing.lg,alignItems:"stretch"}}>
      <View testID="month-column" style={{flex:wide?1.35:undefined,minWidth:0,gap:spacing.lg}}>
        <Panel>
          <Row>
            <Heading>{title(month+"-01",{month:"long",year:"numeric"})}</Heading>
            <View style={{flexDirection:"row",gap:spacing.sm}}>
              <Control accessibilityRole="button" accessibilityLabel="Previous month" style={{width:44}}
                onPress={()=>move(shiftMonth(month,-1))}>
                <Feather name="chevron-left" color={t.text} size={18}/>
              </Control>
              <Button title="Today" variant="secondary" onPress={()=>{move(currentMonth(),localDate());selectDate(localDate());}}/>
              <Control accessibilityRole="button" accessibilityLabel="Next month" style={{width:44}}
                onPress={()=>move(shiftMonth(month,1))}>
                <Feather name="chevron-right" color={t.text} size={18}/>
              </Control>
            </View>
          </Row>
          <View style={{flexDirection:"row",flexWrap:"wrap",rowGap:spacing.xs}}>
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=><Text key={d}
              style={{...t.font.medium,width:"14.28%",textAlign:"center",color:t.muted,paddingVertical:spacing.sm}}>{d}</Text>)}
            {Array.from({length:offset+Number(end.slice(-2))},(_,i)=>{
              if(i<offset) return <View key={i} style={{width:"14.28%"}}/>;
              const date=billDate(month,i-offset+1);
              const list=matching.filter(e=>e.date===date);
              const today=date===localDate();
              const selected=day===date;
              return <Control tone="date" selected={selected} key={date} accessibilityRole="button"
                accessibilityLabel={date+(today?", today":"")+", "+list.length+" events "+list.map(e=>e.category).join(", ")}
                accessibilityState={{selected}} onPress={()=>selectDate(date)}
                style={{width:"14.28%",height:wide?64:48}}>
                <Text style={{...(today?t.font.bold:t.font.medium),color:selected?t.onPrimary:today?t.primary:t.text,
                  textDecorationLine:today?"underline":"none"}}>{i-offset+1}</Text>
                <View style={{flexDirection:"row",height:6,gap:3,marginTop:4}}>
                  {list.slice(0,3).map((e,j)=><View key={j} style={{width:6,height:6,borderRadius:3,
                    backgroundColor:selected?t.onPrimary:t.events[e.category]??t.muted}}/>)}
                </View>
              </Control>;
            })}
          </View>
          <Row>
            <Label>Event category</Label>
            <Button variant="link" title="Full month agenda" onPress={()=>setDay("")}/>
          </Row>
          <Choices values={filters} value={filter} onChange={setFilter}/>
        </Panel>
        {events && wide && <CashScenario cash={cash} plan={plan}/>}
      </View>
      <View testID="agenda-column" style={{flex:wide?1:undefined,minWidth:0,gap:spacing.lg}}>
        <Panel>
          <Row>
            <Heading>{day?title(day,{weekday:"short",month:"short",day:"numeric"}):"Month agenda"}</Heading>
            <Button title="Add event" disabled={busy} onPress={()=>{reset(day||month+"-01");setEditorOpen(true);}}/>
          </Row>
          {failed ? <Button title="Calendar unavailable - Retry" onPress={()=>reload(n=>n+1)}/> :
            !events ? <Copy>Loading events...</Copy> :
            agenda.length ? agenda.map(showEvent) : <Copy>No matching events {day?"on this date":"this month"}.</Copy>}
        </Panel>
        {editorOpen && <Panel>
          <Row>
            <Heading>{editing?"Edit entire series":"Add a reminder"}</Heading>
            <Button title="Cancel" variant="link" disabled={busy} onPress={()=>{reset(day||month+"-01");setEditorOpen(false);}}/>
          </Row>
          <Field label="Description" value={form.name} maxLength={80} onChangeText={name=>setForm({...form,name})}/>
          <Field label="First date (YYYY-MM-DD)" value={form.start} onChangeText={start=>setForm({...form,start})}/>
          <Field label="Amount (PHP, optional)" keyboardType="decimal-pad" value={form.amount} onChangeText={amount=>setForm({...form,amount})}/>
          <Label>Category</Label>
          <Choices values={categories} value={form.category} onChange={category=>setForm({...form,category})}/>
          <Label>Repeat</Label>
          <Choices values={["once","monthly","yearly"]} value={form.repeat} onChange={repeat=>setForm({...form,repeat})}/>
          <ErrorText error={notice}/>
          <Button disabled={busy} title="Save reminder" onPress={()=>save()}/>
          {editing && <Button disabled={busy} title={confirm?"Confirm removal of entire series":"Remove series"} variant="danger" onPress={()=>save(true)}/>}
          <Button disabled={busy} title="Reset to selected date" variant="secondary" onPress={()=>reset(day||month+"-01")}/>
        </Panel>}
        {day!=="" && events && <>
          <Panel>
            <Heading>Upcoming payments</Heading>
            {payments.length?payments.map(showEvent):<Copy>No other upcoming payments this month.</Copy>}
          </Panel>
          <Panel>
            <Heading>Scheduled activities</Heading>
            {activities.length?activities.map(showEvent):<Copy>No other upcoming activities this month.</Copy>}
          </Panel>
        </>}
        {events && !wide && <CashScenario cash={cash} plan={plan}/>}
      </View>
    </View>
  </Page>;
}

function CashScenario({cash,plan}:{cash:number;plan:ReturnType<typeof forecast>}) {
  return <Panel>
    <Heading>Monthly cash scenario</Heading>
    <HelpButton topic="forecast" label="How remaining cash is estimated"/>
    <DataTable headers={["Cash flow","Amount"]} rows={[
      ["Current cash",money(cash)],["Planned income",money(plan.income)],
      ["Payments",money(plan.payments)],["Savings",money(plan.savings)],["Remaining",money(plan.remaining)]
    ]}/>
    <Copy>Uses today's balance for this month in isolation. Assumes all plans are outstanding. Excludes paid bills, custom reminders and {plan.unknown} unknown amounts. Set contribution dates in Savings. Add income plans manually.</Copy>
  </Panel>;
}

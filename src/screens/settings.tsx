import { HelpButton } from "../ui/help";
import { clearAlerts, scheduleAlerts } from "../data/alerts";
import type { Occurrence } from "../domain/calendar";
import { localDate } from "../domain/money";
import { Platform, Share } from "react-native";
import { useAuth } from "../data/auth";
import { useEffect, useState } from "react";
import { useFinance } from "../data/store";
import { moneyInput, parseMoney } from "../domain/money";
import {
  Button,
  Choices,
  Copy,
  ErrorText,
  Field,
  Heading,
  Page,
  Panel,
} from "../ui/components";
export default function Settings() {
  const { data, update } = useFinance();
  const { user, client } = useAuth();
  const [name,setName] = useState(data.settings.displayName ?? "");
  const [alerts,setAlerts] = useState("");
  const [old,setOld] = useState("");
  const [next,setNext] = useState("");
  const [repeat,setRepeat] = useState("");
  const [income, setIncome] = useState(moneyInput(data.settings.monthlyIncome)),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  useEffect(() => {
    setIncome(moneyInput(data.settings.monthlyIncome));
  }, [data.settings.monthlyIncome]);
  return (
    <Page title="Settings" subtitle="Manage your account and preferences.">
      <Panel>
        <Heading>Profile</Heading>
        <HelpButton/>
        <Field label="Display name" value={name} onChangeText={setName} maxLength={80}/>
        <Button title="Save profile" onPress={()=>update(s=>({...s,settings:{...s.settings,displayName:name.trim()||undefined}}))}/>
        <Heading>Appearance</Heading>
        <Choices
          values={["system", "light", "dark"] as const}
          value={data.settings.theme}
          onChange={(theme) =>
            update((s) => ({ ...s, settings: { ...s.settings, theme } }))
          }
        />
      </Panel>
      <Panel>
        <Heading>Reminder window (days ahead)</Heading>
        <Choices values={["0","1","3","7"]} value={String(data.settings.reminderDays ?? 3)}
          onChange={days=>update(s=>({...s,settings:{...s.settings,reminderDays:Number(days)}}))}/>
        {Platform.OS!=="web" && <>
          <Copy>Schedule one generic alert per day at 9 AM Manila time for events in the next 30 days. Refresh after edits or changes to timing.</Copy>
          <Button title="Schedule or refresh device alerts" onPress={async()=>{
            try {
              const today = localDate();
              const end = new Date(Date.parse(today)+30*86400000).toISOString().slice(0,10);
              const rows = await client.api<Occurrence[]>("v1/calendar?from="+today+"&to="+end);
              setAlerts(await scheduleAlerts(rows,data.settings.reminderDays??3));
            } catch { setAlerts("Scheduling failed. Check permissions and native build."); }
          }}/>
          <Button variant="secondary" title="Cancel device alerts" onPress={()=>clearAlerts().then(()=>setAlerts("Alerts canceled.")).catch(()=>setAlerts("Cancellation failed."))}/>
          <Copy>{alerts}</Copy>
        </>}
        <Heading>Default repayment method</Heading>
        <Choices values={["avalanche","snowball"] as const} value={data.settings.strategy ?? "avalanche"}
          onChange={strategy=>update(s=>({...s,settings:{...s.settings,strategy}}))}/>
        <Heading>Monthly income</Heading>
        <Field
          label="Monthly take-home income (₱; optional)"
          value={income}
          onChangeText={setIncome}
          keyboardType="decimal-pad"
        />
        <ErrorText error={error} />
        <Button
          title="Save income"
          onPress={() => {
            const n = parseMoney(income);
            if (n === null) {
              setError("Enter a valid amount.");
              return;
            }
            setError("");
            update((s) => ({
              ...s,
              settings: { ...s.settings, monthlyIncome: n },
            }));
          }}
        />
      </Panel>
      <Panel>
        <Heading>Account and privacy</Heading>
        <Copy>{user.email}</Copy>
        <Field label="Current PUNDO password" secureTextEntry autoCapitalize="none" value={old} onChangeText={setOld}/>
        <Field label="New password" secureTextEntry autoCapitalize="none" value={next} onChangeText={setNext}/>
        <Field label="Confirm new password" secureTextEntry autoCapitalize="none" value={repeat} onChangeText={setRepeat}/>
        <Button title="Change password and sign out" onPress={async()=>{
          if(!old || !next || next!==repeat) return setError("Check current and matching new passwords.");
          try {
            await client.api("auth/manage/info","POST",{oldPassword:old,newPassword:next});
            await client.endSession();
          } catch {setError("Could not confirm password change. Check password requirements and connection.");}
        }}/>
        <ErrorText error={error}/>
        <Copy>Exports contain private PHP records in centavos. Store them securely.</Copy>
        <Button title="Export my records (JSON)" onPress={async () => {
          try {
            const message = JSON.stringify(await client.api("v1/export"), null, 2);
            if (Platform.OS !== "web") { await Share.share({ message }); return; }
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([message], {type:"application/json"}));
            link.download = "pundo.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 30000);
          } catch { setError("Export failed. Check your connection."); }
        }} />
        <Copy>Manual entries sync to this account. Old local records remain separate. Never enter card numbers or banking credentials.</Copy>
        {confirm && <Copy>Sign out on every device?</Copy>}
        <Button title={confirm ? "Confirm sign out everywhere" : "Sign out"} variant="danger"
          onPress={() => {
            if (!confirm) return setConfirm(true);
            client.logout().catch(() => setError("Sign out failed. Check your connection and retry."));
          }} />
        {confirm && <Button title="Cancel" variant="secondary" onPress={() => setConfirm(false)} />}
      </Panel>
    </Page>
  );
}

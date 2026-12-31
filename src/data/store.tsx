import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Button, ErrorText, Loading } from "../ui/components";
import { ThemeProvider, useTheme } from "../ui/theme";
import { useAuth } from "./auth";
import { ApiError } from "./client";
import { repository } from "./remote";
import type { FinanceState } from "../domain/models";

type Store = {
  data: FinanceState;
  update: (fn: (old: FinanceState) => FinanceState) => void;
  ready: boolean;
  error: string | null;
};
const Context = createContext<Store | null>(null);
export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const { client } = useAuth();
  const [data, setData] = useState<FinanceState>();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);
  const [remote] = useState(() => repository(client));
  useEffect(() => {
    let active = true;
    remote.load().then(next => { if (active) setData(next); })
      .catch(e => {
        if (!active) return;
        const reason = e instanceof ApiError ? "HTTP " + e.status : "Check the connection and API version";
        setError("Could not load your finances. " + reason + ". Check the API and migrations.");
      });
    return () => { active = false; };
  }, [remote, attempt]);
  if (!data) return <View style={{ flex: 1, padding:20, backgroundColor:t.bg, justifyContent: "center", alignItems: "center", gap: 12 }}>
    {error ? <>
      <ErrorText error={error}/>
      <Button title="Reload" onPress={() => { setError(null); setAttempt(x => x + 1); }} />
      <Button title="Sign out" onPress={() => client.logout().catch(() => setError("Sign out failed. Retry when online."))} />
    </> : <Loading />}
  </View>;
  const update: Store["update"] = async fn => {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setError(null);
    try {
      await remote.save(data, fn(data));
      setData(await remote.load());
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setError("Edit rejected. Check names, dates, amounts and rates.");
      else {
        setData(undefined);
        setError(e instanceof ApiError && e.status === 409 ? "Another session edited this record. Reload before editing." :
          "Could not confirm the save. Reload and check the record before retrying.");
      }
    } finally { locked.current = false; setSaving(false); }
  };
  return <Context.Provider value={{ data, update, ready: !saving, error }}><ThemeProvider preference={data.settings.theme}>{children}</ThemeProvider></Context.Provider>;
}
export function useFinance() {
  const c = useContext(Context);
  if (!c) throw Error("FinanceProvider missing");
  return c;
}

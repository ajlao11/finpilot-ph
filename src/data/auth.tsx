import React, { createContext, useContext, useEffect, useState } from "react";
import { Loading } from "../ui/components";
import { Platform } from "react-native";
import { clearAlerts } from "./alerts";
import * as SecureStore from "expo-secure-store";
import { ApiError, createClient, type User, type Client } from "./client";
import Login from "../screens/login";

const web = Platform.OS === "web";
const cookies = web && !__DEV__;
const base = cookies ? "" : process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ ? Platform.OS === "android" ? "http://10.0.2.2:5080" : "http://localhost:5080" : "");
// Never submit a cached production or development session to a beta server.
const key = process.env.EXPO_PUBLIC_PUNDO_PREVIEW === "1" && !web
  ? "pundo.preview." + base.replace(/[^a-zA-Z0-9.-]/g, "_") + ".session.v1"
  : "finpilot.session.v1";
const Context = createContext<{ client: Client; user: User } | null>(null);
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw Error("Session required");
  return auth;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<{ client: Client; user: User } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  function makeClient() {
    return createClient(base, cookies, async tokens => {
      if (web) return;
      if (tokens) await SecureStore.setItemAsync(key, JSON.stringify(tokens));
      else { await SecureStore.deleteItemAsync(key); await clearAlerts().catch(()=>{}); }
    }, () => {
      setSession(null);
      setNotice("Session ended. Sign in again.");
    });
  }
  const configured = __DEV__ || web || base.startsWith("https://");
  useEffect(() => {
    let active = true;
    async function restore() {
      if (!configured) throw Error();
      const raw = web ? null : await SecureStore.getItemAsync(key);
      if (!cookies && !raw) return;
      const client = makeClient();
      const user = await client.identify(raw ? JSON.parse(raw) : undefined);
      if (active) setSession({ client, user });
    }
    restore().catch(e => {
      if (active && !(e instanceof ApiError && e.status === 401))
        setNotice("Could not restore your session. Check the API connection.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!cookies || !session || typeof window === "undefined") return;
    const check = () => { session.client.api("auth/me").catch(() => {}); };
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [session]);
  if (loading) return <Loading />;
  if (!session) return <Login notice={notice} submit={async (mode, email, password, code) => {
    if (!configured) throw Error();
    const client = makeClient();
    if (mode === "login") setSession({ client, user: await client.login(email, password) });
    else await client.publicPost(mode, mode === "resetPassword"
      ? { email, resetCode: code, newPassword: password }
      : mode === "register" ? { email, password } : { email });
  }} />;
  return <Context.Provider key={session.user.id} value={session}>{children}</Context.Provider>;
}

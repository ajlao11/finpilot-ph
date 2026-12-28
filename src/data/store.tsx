import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FinanceState } from "../domain/models";
import { demoState, emptyState } from "./seed";
const STORAGE_KEY = "finpilot:finance:v1";
type Store = {
  data: FinanceState;
  update: (fn: (old: FinanceState) => FinanceState) => void;
  reset: (demo: boolean) => void;
  ready: boolean;
  error: string | null;
};
const Context = createContext<Store | null>(null);
export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(demoState);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = useRef(false);
  const writeQueue = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as FinanceState;
        if (
          parsed.version !== 1 ||
          !Array.isArray(parsed.accounts) ||
          !Array.isArray(parsed.bills) ||
          !Array.isArray(parsed.goals) ||
          !Array.isArray(parsed.expenses) ||
          !parsed.settings
        )
          throw new Error("Unsupported data");
        setData(parsed);
      })
      .catch(() => {
        if (active) {
          blocked.current = true;
          setError(
            "Saved data could not be loaded. Changes will not be saved until you explicitly reset local data.",
          );
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || blocked.current) return;
    const snapshot = JSON.stringify(data);
    writeQueue.current = writeQueue.current
      .catch(() => {})
      .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
      .then(() => setError(null))
      .catch(() =>
        setError(
          "Could not save changes on this device. Keep the app open and retry an edit.",
        ),
      );
  }, [data, ready]);
  const update: Store["update"] = (fn) => setData(fn);
  const reset = (withDemo: boolean) => {
    blocked.current = false;
    setError(null);
    setData(withDemo ? demoState() : emptyState());
  };
  return (
    <Context.Provider value={{ data, update, reset, ready, error }}>
      {children}
    </Context.Provider>
  );
}
export function useFinance() {
  const c = useContext(Context);
  if (!c) throw Error("FinanceProvider missing");
  return c;
}

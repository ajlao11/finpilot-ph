import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { useFinance } from "../data/store";
const light = {
  dark: false,
  bg: "#F4F7F8",
  panel: "#FFFFFF",
  subtle: "#EDF3F2",
  border: "#D9E5E2",
  text: "#142A32",
  muted: "#526A72",
  accent: "#176B5D",
  accentInk: "#FFFFFF",
  positive: "#13765A",
  warn: "#9B5318",
  danger: "#AA3636",
  nav: "#142D39",
  navText: "#D5E7E7",
};
const dark = {
  dark: true,
  bg: "#101C28",
  panel: "#1B2A38",
  subtle: "#233745",
  border: "#344955",
  text: "#F0F6F5",
  muted: "#AFC1C6",
  accent: "#74E4B4",
  accentInk: "#0B3028",
  positive: "#74E4B4",
  warn: "#F5BE83",
  danger: "#FFA7A7",
  nav: "#142735",
  navText: "#D9E9E9",
};
const C = createContext(light);
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { data } = useFinance();
  const system = useColorScheme();
  const darkMode =
    data.settings.theme === "dark" ||
    (data.settings.theme === "system" && system === "dark");
  return <C.Provider value={darkMode ? dark : light}>{children}</C.Provider>;
}
export const useTheme = () => useContext(C);

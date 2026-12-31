import React, { createContext, useContext } from "react";
import { useColorScheme, type TextStyle } from "react-native";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { light, resolveTheme } from "./tokens";

const fonts = { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold };
const system = {
  body: {fontWeight:"400"}, medium:{fontWeight:"600"},
  bold:{fontWeight:"700"}, display:{fontWeight:"800"},
} satisfies Record<string,TextStyle>;
const inter = {
  body:{fontFamily:"Inter_400Regular"}, medium:{fontFamily:"Inter_600SemiBold"},
  bold:{fontFamily:"Inter_700Bold"}, display:{fontFamily:"Inter_800ExtraBold"},
};
const Typography = createContext<typeof inter | typeof system>(system);
const Colors = createContext(light);

export function BrandProvider({children}:{children:React.ReactNode}) {
  const [loaded] = useFonts(fonts);
  return <Typography.Provider value={loaded ? inter : system}>
    <ThemeProvider preference="system">{children}</ThemeProvider>
  </Typography.Provider>;
}

export function ThemeProvider({children, preference}:{
  children:React.ReactNode; preference:"system"|"light"|"dark";
}) {
  const scheme = useColorScheme();
  return <Colors.Provider value={resolveTheme(preference,scheme)}>{children}</Colors.Provider>;
}
export function useTheme() {
  return {...useContext(Colors), font:useContext(Typography)};
}

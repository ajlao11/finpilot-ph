import React from "react";
import Feather from "@expo/vector-icons/Feather";
import {
  View,
  Text,

  ScrollView,
  KeyboardAvoidingView, Platform,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";
import { Slot, router, usePathname } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Control, ErrorText, Wordmark } from "./components";
import { brand, spacing } from "./tokens";
import { useTheme } from "./theme";
import { useFinance } from "../data/store";
const nav = [
  { title: "Overview", path: "/", icon: "grid" },
  { title: "Calendar", path: "/calendar", icon: "calendar" },
  { title: "Accounts", path: "/accounts", icon: "credit-card" },
  { title: "Strategy", path: "/strategy", icon: "trending-up" },
  { title: "Savings", path: "/savings", icon: "target" },
  { title: "Bills", path: "/bills", icon: "file-text" },
  { title: "Explore", path: "/explore", icon: "compass" },
  { title: "Settings", path: "/settings", icon: "settings" },
] as const;
export function AppShell() {
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const t = useTheme();
  const path = usePathname();
  const scroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  React.useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[path]);
  React.useEffect(()=>{
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const page = nav.find(n=>n.path===path)?.title;
      document.title = page ? page+" | "+brand.name : brand.name;
    }
  },[path]);
  const { ready, error } = useFinance();
  const navigation = nav
    .filter((n) => desktop || n.path !== "/settings")
    .map((n) => (
      <Control tone="nav" selected={path===n.path}
        key={n.path}
        accessibilityRole="link"
        accessibilityState={{ selected: path === n.path }}
        onPress={() => router.navigate(n.path)}
        style={{
          flexDirection: desktop ? "row" : "column",
          alignItems: "center",
          gap: desktop ? 12 : 3,
          justifyContent: desktop ? "flex-start" : "center",
          borderRadius: 8,
          padding: desktop ? 10 : 8,
          minWidth: desktop ? 0 : 50,
          minHeight: 44,
        }}
      >
        <Feather name={n.icon} size={18} color={path===n.path?t.navSelectedText:t.navText}/>
        <Text
          style={{
            fontSize: desktop ? 14 : 11,
            color: path === n.path ? t.navSelectedText : t.navText,
            ...(path===n.path?t.font.bold:t.font.medium),
          }}
        >
          {n.title}
        </Text>
      </Control>
    ));
  return (
    <SafeAreaView testID="workspace" style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <View style={{ flex: 1, flexDirection: desktop ? "row" : "column" }}>
        {desktop && (
          <ScrollView style={{backgroundColor:t.nav,maxWidth:228,width:228,borderRightWidth:1,borderRightColor:t.border}}
            contentContainerStyle={{padding:spacing.lg,gap:spacing.sm,flexGrow:1}}
          >
            <View style={{paddingVertical:spacing.xl}}><Wordmark navigation/></View>
            {navigation}
            <View style={{ flex: 1 }} />
            <Text style={{ ...t.font.body, color: t.navText, fontSize: 12 }}>
              Signed in · PHP
            </Text>
          </ScrollView>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            style={{
              paddingHorizontal: desktop ? 30 : 16,
              paddingVertical: desktop?16:8,
              borderBottomColor: t.border,
              borderBottomWidth: 1,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: t.panel,
            }}
          >
            {desktop ? <Text style={{...t.font.bold,fontSize:15,color:t.text}}>Personal finance workspace</Text> : <Wordmark compact/>}
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 9 }}
            >
              <Text style={{ color: t.muted, fontSize: 12, ...t.font.medium }}>
                Synced · PHP
              </Text>
              {!desktop && (
                <Control
                  accessibilityRole="button"
                  accessibilityLabel="Open settings"
                  onPress={() => router.navigate("/settings")}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",

                    borderRadius: 8,
                  }}
                >
                  <Feather name="settings" size={19} color={t.text}/>
                </Control>
              )}
            </View>
          </View>
          {!ready && (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <ActivityIndicator color={t.primary} />
            </View>
          )}
          <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
          <ScrollView ref={scroll}
            style={!ready ? { display: "none" } : undefined}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: desktop ? spacing.page : spacing.lg,
              paddingBottom: 36,
              alignItems: "center",
            }}
          >
            <View style={{ width: "100%", maxWidth: 1160, gap: 12 }}>
              <ErrorText error={error??""}/>
              <Slot />
            </View>
          </ScrollView>
          </KeyboardAvoidingView>
          {!desktop && (
            <View style={{ backgroundColor: t.nav, paddingVertical: 4, borderTopColor:t.border, borderTopWidth:1 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  flexGrow: 1,
                  justifyContent: "space-around",
                  paddingHorizontal: 5,
                  gap: 2,
                }}
              >
                {navigation}
              </ScrollView>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

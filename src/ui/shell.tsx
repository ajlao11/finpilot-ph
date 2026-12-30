import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView, Platform,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";
import { Slot, router, usePathname } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "./theme";
import { useFinance } from "../data/store";
const nav = [
  { title: "Overview", path: "/", icon: "◈" },
  { title: "Calendar", path: "/calendar", icon: "▦" },
  { title: "Accounts", path: "/accounts", icon: "▣" },
  { title: "Strategy", path: "/strategy", icon: "▲" },
  { title: "Savings", path: "/savings", icon: "◎" },
  { title: "Bills", path: "/bills", icon: "≡" },
  { title: "Explore", path: "/explore", icon: "⌕" },
  { title: "Settings", path: "/settings", icon: "⚙︎" },
] as const;
export function AppShell() {
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const t = useTheme();
  const path = usePathname();
  const { ready, error } = useFinance();
  const navigation = nav
    .filter((n) => desktop || n.path !== "/settings")
    .map((n) => (
      <Pressable
        key={n.path}
        accessibilityRole="link"
        accessibilityState={{ selected: path === n.path }}
        onPress={() => router.navigate(n.path)}
        style={{
          flexDirection: desktop ? "row" : "column",
          alignItems: "center",
          gap: desktop ? 12 : 3,
          backgroundColor: path === n.path ? t.accent : "transparent",
          borderRadius: 11,
          padding: desktop ? 13 : 9,
          minWidth: desktop ? 0 : 50,
          minHeight: 44,
        }}
      >
        <Text
          style={{
            fontSize: desktop ? 19 : 17,
            color: path === n.path ? t.accentInk : t.navText,
            fontWeight: "bold",
          }}
        >
          {n.icon}
        </Text>
        <Text
          style={{
            fontSize: desktop ? 14 : 10,
            color: path === n.path ? t.accentInk : t.navText,
            fontWeight: "600",
          }}
        >
          {n.title}
        </Text>
      </Pressable>
    ));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <View style={{ flex: 1, flexDirection: desktop ? "row" : "column" }}>
        {desktop && (
          <View
            style={{ backgroundColor: t.nav, width: 228, padding: 18, gap: 10 }}
          >
            <View style={{ paddingVertical: 20, gap: 4 }}>
              <Text
                style={{ fontSize: 25, fontWeight: "800", color: "#74E4B4" }}
              >
                ◈ FinPilot PH
              </Text>
              <Text style={{ fontSize: 12, color: t.navText }}>
                Personal finance
              </Text>
            </View>
            {navigation}
            <View style={{ flex: 1 }} />
            <Text style={{ color: t.navText, fontSize: 12 }}>
              Signed in · PHP
            </Text>
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            style={{
              paddingHorizontal: desktop ? 30 : 16,
              paddingVertical: 14,
              borderBottomColor: t.border,
              borderBottomWidth: 1,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: t.panel,
            }}
          >
            <Text
              style={{
                fontSize: desktop ? 15 : 22,
                fontWeight: "800",
                color: t.text,
              }}
            >
              {desktop ? "Personal finance workspace" : "◈ FinPilot PH"}
            </Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 9 }}
            >
              <Text style={{ color: t.muted, fontSize: 11, fontWeight: "600" }}>
                Synced · PHP
              </Text>
              {!desktop && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open settings"
                  onPress={() => router.navigate("/settings")}
                  style={{
                    minWidth: 34,
                    minHeight: 34,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: t.subtle,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ color: t.text, fontSize: 20 }}>⚙︎</Text>
                </Pressable>
              )}
            </View>
          </View>
          {!ready && (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <ActivityIndicator color={t.accent} />
            </View>
          )}
          <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
          <ScrollView
            style={!ready ? { display: "none" } : undefined}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: desktop ? 28 : 16,
              paddingBottom: 36,
              alignItems: "center",
            }}
          >
            <View style={{ width: "100%", maxWidth: 1160, gap: 12 }}>
              {error && <Text style={{ color: t.danger }}>{error}</Text>}
              <Slot />
            </View>
          </ScrollView>
          </KeyboardAvoidingView>
          {!desktop && (
            <View style={{ backgroundColor: t.nav, paddingVertical: 5 }}>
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

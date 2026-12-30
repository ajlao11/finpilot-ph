import { useState } from "react";
import { ScrollView, View, TextInput, Text, Pressable, StyleSheet } from "react-native";
import { ApiError } from "../data/client";

const labels = { login: "Sign in", register: "Create account", forgotPassword: "Request reset code",
  resetPassword: "Reset password", resendConfirmationEmail: "Resend verification" };
type Mode = keyof typeof labels;
export default function Login({ notice, submit }: {
  notice: string; submit: (mode: Mode, email: string, password: string, code: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [repeat, setRepeat] = useState("");
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState(notice);
  const [busy, setBusy] = useState(false);
  const needsPassword = mode === "login" || mode === "register" || mode === "resetPassword";
  function select(next: Mode) {
    setMode(next); setRepeat(""); setVisible(false); setPassword(""); setCode(""); setMessage("");
  }
  async function send() {
    if (busy) return;
    if (needsPassword && mode !== "login" && password !== repeat) return setMessage("Passwords must match.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || (needsPassword && !password) ||
      (mode === "resetPassword" && !code.trim())) return setMessage("Complete the required fields.");
    if (needsPassword && mode !== "login" && (password.length < 6 || !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)))
      return setMessage("Use six or more characters with uppercase, lowercase, a digit and a symbol.");
    setBusy(true);
    try {
      await submit(mode, email.trim(), password, code.trim());
      if (mode !== "login") {
        select(mode === "forgotPassword" ? "resetPassword" : "login");
        setMessage(mode === "resetPassword" ? "Password updated. Sign in again." :
          "Request received. Check your email if verification or a reset is required.");
      }
    } catch (e) {
      setMessage(e instanceof ApiError ? e.status === 429 ? "Too many attempts. Try again later." :
        "Check your details and verification status, then try again." : "Cannot reach FinPilot. Check the server and connection.");
    } finally { setBusy(false); }
  }
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
    <View style={s.panel}>
      <Text style={{ color: "#087765", fontWeight: "800", fontSize: 19 }}>FinPilot PH</Text>
      <Text style={{ fontSize: 27, fontWeight: "700" }}>{labels[mode]}</Text>
      <TextInput style={s.field} accessibilityLabel="Email" placeholder="Email" autoCapitalize="none"
        keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
      {mode === "resetPassword" && <TextInput style={s.field} placeholder="Reset code" autoCapitalize="none"
        value={code} onChangeText={setCode} />}
      {needsPassword && <TextInput style={s.field} accessibilityLabel="Password" placeholder="Password" secureTextEntry={!visible}
        autoCapitalize="none" value={password} onChangeText={setPassword} onSubmitEditing={send} />}
      {needsPassword && mode !== "login" && <TextInput style={s.field} accessibilityLabel="Confirm password"
        placeholder="Confirm password" secureTextEntry={!visible} autoCapitalize="none" value={repeat} onChangeText={setRepeat} />}
      {needsPassword && <Text accessibilityRole="button" onPress={() => setVisible(!visible)}>{visible ? "Hide password" : "Show password"}</Text>}
      {needsPassword && mode !== "login" && <Text>Use at least six characters with upper and lowercase letters, a digit and a symbol.</Text>}
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Pressable disabled={busy} accessibilityRole="button" style={s.button} onPress={send}>
        <Text style={{ color: "white", fontWeight: "700" }}>{busy ? "Working…" : labels[mode]}</Text>
      </Pressable>
      {(Object.keys(labels) as Mode[]).filter(x => x !== mode).map(x =>
        <Pressable key={x} disabled={busy} accessibilityRole="button" onPress={() => select(x)}>
          <Text style={{ color: "#087765", paddingVertical: 5 }}>{labels[x]}</Text>
        </Pressable>)}
    </View>
  </ScrollView>;
}
const s = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#eff6f5", padding: 24 },
  panel: { width: "100%", maxWidth: 440, backgroundColor: "white", padding: 26, gap: 14, borderRadius: 20 },
  field: { padding: 14, borderWidth: 1, borderRadius: 10, borderColor: "#9aacb8", color: "#142433" },
  button: { backgroundColor: "#087765", padding: 16, alignItems: "center", borderRadius: 10 },
});

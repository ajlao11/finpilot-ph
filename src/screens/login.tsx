import { HelpButton } from "../ui/help";
import { useState, useEffect } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Button, Copy, Field, Heading, Panel, Wordmark } from "../ui/components";
import { useTheme } from "../ui/theme";
import { brand, spacing } from "../ui/tokens";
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
        "Check your details and verification status, then try again." : "Cannot reach PUNDO. Check the server and connection.");
    } finally { setBusy(false); }
  }
  const t = useTheme();
  useEffect(()=>{
    if (Platform.OS === "web" && typeof document !== "undefined")
      document.title = labels[mode]+" | "+brand.name;
  },[mode]);
  return <SafeAreaView testID="authentication" style={{flex:1,backgroundColor:t.bg}}>
    <StatusBar style={t.dark?"light":"dark"}/>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
        flexGrow:1,justifyContent:"center",alignItems:"center",padding:spacing.lg
      }}>
        <View style={{width:"100%",maxWidth:440}}>
          <Panel>
            <Wordmark/>
            <HelpButton/>
            <View style={{height:2,backgroundColor:t.accent}}/>
            <Heading>{labels[mode]}</Heading>
            <Field label="Email" autoCapitalize="none" keyboardType="email-address"
              autoComplete="email" value={email} onChangeText={setEmail}/>
            {mode==="resetPassword" && <Field label="Reset code" autoCapitalize="none"
              value={code} onChangeText={setCode}/>}
            {needsPassword && <Field label="Password" secureTextEntry={!visible}
              autoCapitalize="none" value={password} onChangeText={setPassword} onSubmitEditing={send}/>}
            {needsPassword && mode!=="login" && <Field label="Confirm password"
              secureTextEntry={!visible} autoCapitalize="none" value={repeat} onChangeText={setRepeat}/>}
            {needsPassword && <Button variant="link" title={visible?"Hide password":"Show password"}
              onPress={()=>setVisible(!visible)}/>}
            {needsPassword && mode!=="login" &&
              <Copy>Use at least six characters with upper and lowercase letters, a digit and a symbol.</Copy>}
            {!!message && <Text accessibilityLiveRegion="polite" style={{...t.font.medium,color:t.text,
              backgroundColor:t.subtle,padding:spacing.md}}>{message}</Text>}
            <Button disabled={busy} title={busy?"Working...":labels[mode]} onPress={send}/>
            <View style={{borderTopWidth:1,borderTopColor:t.border,paddingTop:spacing.sm}}>
              {(Object.keys(labels) as Mode[]).filter(x=>x!==mode).map(x=>
                <Button key={x} variant="link" title={labels[x]} disabled={busy} onPress={()=>select(x)}/>)}
            </View>
          </Panel>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

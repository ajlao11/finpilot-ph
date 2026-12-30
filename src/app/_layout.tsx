import { AuthProvider } from "../data/auth";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FinanceProvider } from "../data/store";
import { ThemeProvider } from "../ui/theme";
import { AppShell } from "../ui/shell";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FinanceProvider>
          <ThemeProvider>
            <AppShell />
          </ThemeProvider>
        </FinanceProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

import { SafeAreaProvider } from "react-native-safe-area-context";
import { FinanceProvider } from "../data/store";
import { ThemeProvider } from "../ui/theme";
import { AppShell } from "../ui/shell";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <FinanceProvider>
        <ThemeProvider>
          <AppShell />
        </ThemeProvider>
      </FinanceProvider>
    </SafeAreaProvider>
  );
}

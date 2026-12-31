import { AuthProvider } from "../data/auth";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FinanceProvider } from "../data/store";
import { BrandProvider } from "../ui/theme";
import { AppShell } from "../ui/shell";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <BrandProvider>
      <AuthProvider>
        <FinanceProvider>
          <AppShell />
        </FinanceProvider>
      </AuthProvider>
      </BrandProvider>
    </SafeAreaProvider>
  );
}

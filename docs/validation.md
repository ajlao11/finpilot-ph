# Starter validation

The following checks were run while generating this starter:
- Node financial unit tests: 7 passing (money parsing, exact demo debt projection, insufficient budget, minimum allocation, credit/account separation, savings, bill/month totals).
- TypeScript type checking: passed.
- Expo web export: passed.
- Expo Android and iOS JavaScript bundle exports: passed (not signed native builds).
- Chromium browser smoke test: opened all main screens, added a debit account, reloaded the dashboard to verify persistence, marked a monthly bill paid, switched marketplace modes, switched dark mode and tested a 390-pixel mobile viewport. No browser page errors or horizontal document overflow were observed.
- Expo tooling reported native client module compatibility with Expo Go; an actual Android/iOS device and a matching Expo Go version were not available to validate the native runtime.
- ESLint setup could not complete due to a package-fetch timeout. Type checking is included; add a lint configuration in future.
- .NET SDK was not available in the generation environment; build and test the included backend scaffold on your machine before integration.

Web prototype is manual, local-only and uses unencrypted storage. No actual bank integration, cloud sync or auth is included.

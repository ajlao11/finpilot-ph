# FinPilot PH contributor guidance
- Read README and docs/architecture.md before major changes.
- Keep Android, iOS, and web compatible. Use Expo Router; routes live in src/app. Keep business logic in src/domain and UI in src/screens or src/ui.
- Use the SDK-compatible package installer (npx expo install <package>) and official documentation at https://docs.expo.dev/.
- Monetary amounts are integer PHP centavos; rates are basis points. Do not mix peso and centavo values. Add tests whenever financial calculations change.
- Never treat available credit as savings or assume approval for a card. Estimates must identify assumptions and unknown minimums.
- Never collect credentials, full card numbers, CVVs or PINs. Do not send private records to an unauthenticated API. Market data needs a source, effective date or checked date and clear limitations.
- Run npm test, npm run typecheck and npm run build:web before submitting changes. Build the .NET API where the SDK is available.

# Architecture and next steps

## Current MVP

Expo Router file-based routing, React Native primitives, responsive mobile navigation/desktop sidebar, shared React theme tokens, React Context and AsyncStorage storage adapter. TypeScript domain uses integer PHP centavos; rate fields are basis points (300 = 3%). Node's built-in test runner checks financial functions and edge cases. A stateless ASP.NET Core Minimal API offers a matching centavo-based debt estimate to start server-side work. The API is optional and not called by the frontend.

Keep domain and rendering independent. Never collect full credit card numbers, CVVs, PINs or passwords. Current local storage is unencrypted. Before real use, add opt-in encrypted persistence with a device-protected key, secure token storage, backup/export and deletion.

## Target backend (not implemented)

ASP.NET Core .NET 10 + EF Core + PostgreSQL. Separate projects when complexity increases:
- FinPilot.Api: authenticated request handling, validation, per-user authorization, OpenAPI, versioned DTOs.
- FinPilot.Core: deterministic debt, billing and savings calculations, entities, domain rules.
- FinPilot.Infrastructure: EF Core mappings, migrations, PostgreSQL, provider integrations, background jobs.
- FinPilot.Tests: calculation parity, integration, security and concurrency tests.

Suggested entities: User, FinancialAccount, CreditAccountDetails, Statement, Transaction, BillTemplate, BillOccurrence, Goal, GoalContribution, Product, ProductRateSnapshot, Promotion. Every personal record must have an owner, audit timestamps and a concurrency version. Use unique IDs, decimal or integer cents, date-only fields and currency code. Avoid duplicate counts for debit cards linked to the same bank funds.

Implement OIDC/auth, authorize each resource by owner, validate server-side and configure CORS for authorized web origins only. Never put API secrets in public Expo environment variables. Require TLS in production. Mobile local API testing may require the host LAN address rather than localhost; do not transmit real financial data over an unsecured network.

## Roadmap

1. MVP usability: actual device testing, accessibility, richer local validation, financial charts, offline/backup/export.
2. Financial ledger: immutable transactions, transfers, recurring bill occurrences, statement payments, cycle management, rewards points; avoid counting transfers as spending.
3. Secure backend: authentication, database, DTOs, API client (TanStack Query), conflict-aware synchronization, private encrypted local cache. Consider Zustand and NativeWind if complexity warrants.
4. Marketplace: admin-managed source verification, rate/benefit history, effective dates, update reminders, comparison across more products; distinguish bank deposits from non-deposit wallet balances.
5. Reminders: local/remote notifications with permissions and user-configured dates, not guessed due dates.
6. AI: deterministic calculators remain authoritative. AI may explain computed outcomes but must never invent rates, returns or bank data.
7. Release: security review, privacy policy, EAS signing, physical Android and iOS QA, store submission and monitoring.

## Financial validation

- Credit available = limit - debt, not liquid funds; utilization uses credit limit only.
- Repayment budget must cover actual minimum payments. Unknown minimums are flagged. The monthly fixed-rate estimate may not reflect daily issuer interest; ensure final statement residual interest is settled.
- Track savings contributions separately from monthly debt repayment. Yield calculator requires user-confirmed tax assumptions and doesn't model promotional caps.
- Marketplace card benefits are issuer snapshots; don't promise approval or fixed offers.

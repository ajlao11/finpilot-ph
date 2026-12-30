# Architecture and next steps

## Current MVP

Expo Router mounts an Identity session boundary above the owner-specific finance provider. The TypeScript repository loads paginated resources from the authenticated .NET 10 API. Native uses SecureStore. Production browsers use same-origin cookies. Development browser sessions are in memory. Legacy AsyncStorage remains untouched.

EF Core maps Identity, versioned PostgreSQL JSONB finance entries keyed by owner, kind and ID, and a separate product directory. Single-entry updates use optimistic concurrency. Linked postings commit account changes and a log row in one SaveChanges. Calendar occurrences are computed from source rows. All monetary inputs cross the API in integer PHP centavos. Rates are basis points. See [API documentation](../API_DOCUMENTATION.md).

## Future architecture

Separate projects when complexity increases:
- FinPilot.Api: authenticated request handling, validation, per-user authorization, OpenAPI, versioned DTOs.
- FinPilot.Core: deterministic debt, billing and savings calculations, entities, domain rules.
- FinPilot.Infrastructure: EF Core mappings, migrations, PostgreSQL, provider integrations, background jobs.
- FinPilot.Tests: calculation parity, integration, security and concurrency tests.

Suggested entities: User, FinancialAccount, CreditAccountDetails, Statement, Transaction, BillTemplate, BillOccurrence, Goal, GoalContribution, Product, ProductRateSnapshot, Promotion. Every personal record must have an owner, audit timestamps and a concurrency version. Use unique IDs, decimal or integer cents, date-only fields and currency code. Avoid duplicate counts for debit cards linked to the same bank funds.

Retain Identity and owner filtering. Keep production same-origin. Never put API secrets in public Expo environment variables. Require TLS in production. Mobile local API testing may require the host LAN address rather than localhost; do not transmit real financial data over an unsecured network.

## Roadmap

1. MVP usability: actual device testing, accessibility, richer local validation, financial charts, offline/backup/export.
2. Financial ledger: immutable transactions, transfers, recurring bill occurrences, statement payments, cycle management, rewards points; avoid counting transfers as spending.
3. Evaluate conflict-aware synchronization and an encrypted offline cache. Consider Zustand and NativeWind if complexity warrants.
4. Marketplace: admin-managed source verification, rate/benefit history, effective dates, update reminders, comparison across more products; distinguish bank deposits from non-deposit wallet balances.
5. Reminders: local/remote notifications with permissions and user-configured dates, not guessed due dates.
6. AI: deterministic calculators remain authoritative. AI may explain computed outcomes but must never invent rates, returns or bank data.
7. Release: security review, privacy policy, EAS signing, physical Android and iOS QA, store submission and monitoring.

## Financial validation

- Credit available = limit - debt, not liquid funds; utilization uses credit limit only.
- Repayment budget must cover actual minimum payments. Unknown minimums are flagged. The monthly fixed-rate estimate may not reflect daily issuer interest; ensure final statement residual interest is settled.
- Track savings contributions separately from monthly debt repayment. Yield calculator requires user-confirmed tax assumptions and doesn't model promotional caps.
- Marketplace card benefits are issuer snapshots; don't promise approval or fixed offers.

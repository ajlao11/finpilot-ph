# FinPilot PH backend progress

## 2026-12-29 integration checklist

- [x] Retained Identity, added rate limits, short bearer sessions, security stamp validation, cookie protections, email verification and reset delivery adapter.
- [x] Connected private CRUD, settings, goal projections and monthly dashboard to EF. Card payments are dated snapshots within the account payload. Transfer log entries are excluded from spending.
- [x] Added versioned, administrator-managed product records alongside the starter directory. Authorization uses configured Identity IDs.
- [x] Generated FinanceEntries and ProductDirectory after the existing InitialIdentity migration. No reset or automatic update. Products has a UUID key, provider/type index, optimistic version and typed JSONB details. GET /api/v1/settings initializes one versioned record per owner with zero income, zero debt budget and system theme. PUT /api/v1/settings?version=N updates it. Restart older Debug servers that return 404 on this route. Existing entries deserialize optional additions with defaults.
- [x] Release build passed with zero warnings. EF reported no model drift. All six xUnit tests passed with PostgreSQL enabled. The isolated test migrates a unique local database, verifies PostgreSQL 17, checks admin CRUD and starts Kestrel on a temporary loopback port. Node runs the frontend client and repository against that API. The two-user isolation test runs with EF InMemory. The production HTTPS cookie test uses TestServer and a simulated mailbox.
- [ ] Apply reviewed SQL to the intended application database when authorized. PostgreSQL test databases remain intact. No deployment or external push.
- [ ] Verify SMTP delivery, multi-device browser behavior, parallel write races and operational monitoring. Configure restricted database privileges, TLS, backups, persistent protected Data Protection keys, trusted reverse proxy settings, redacted proxy logs and distributed throttling before production. Avoid logging query strings containing verification codes.
- [ ] Review dependencies regularly. The .NET transitive package audit found no known vulnerable packages. npm reported three moderate findings in the Expo fingerprint/minimatch dependency chain. No forced major upgrade was applied.

See [API contracts](API_DOCUMENTATION.md) for changes to the original endpoints. The Expo client now uses authenticated persistence.

## Original finance endpoints

The API now uses the existing .NET 10 Identity and Npgsql configuration. This document supersedes the stateless API setup notes in the original README and architecture overview.

### Local verification

Use .NET 10 and dotnet-ef 10. Supply ConnectionStrings__DefaultConnection through a protected environment or DefaultConnection under ConnectionStrings in development user secrets. Never commit credentials. Run from the repository root.

    dotnet build backend/FinPilot.Api -c Release
    dotnet test backend/FinPilot.Tests -c Release
    dotnet ef migrations has-pending-model-changes --project backend/FinPilot.Api --configuration Release
    dotnet ef migrations script --idempotent --project backend/FinPilot.Api --configuration Release
    dotnet run --project backend/FinPilot.Api -c Release

Review the SQL and confirm the intended database before applying migrations. For a new isolated development database, use `dotnet ef database update --project backend/FinPilot.Api --configuration Release` before running the API. No automatic migration runs at startup. InitialIdentity precedes FinanceEntries and ProductDirectory. The latter adds Entries with an owner foreign key, resource kind, GUID, JSONB payload, UTC timestamps and optimistic version. Identity user deletion cascades to owned entries. Back up before operational changes.

### Authentication

GET /health is public. Use the existing [Identity API](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity-api-authorization?view=aspnetcore-10.0) under /api/auth. Register and login with POST /register and POST /login using Identity email and password fields. For bearer mode use the returned opaque accessToken in the Authorization header with the Bearer scheme. POST /refresh with the refreshToken field and retain the new pair securely. Omit old Authorization headers on login and refresh. GET /api/auth/me returns the authenticated ID and email.

POST /api/auth/logout-all invalidates all devices via security stamp rotation and clears the caller's Identity cookies. Clear client tokens too. Access tokens last 15 minutes and refresh tokens last seven days from issue. Refresh tokens are reusable until expiry or revocation. No device inventory or single-device server revocation yet. Identity cookie sessions use strict same-site policy and eight hours without sliding. Identity endpoints share a 30 requests/minute per-IP limit per process. Default Identity lockout remains in place. Stamp validation adds a database lookup on authenticated requests.

Use HTTPS. Outside Development, insecure /api requests are rejected and application cookies require HTTPS. Configure trusted proxy forwarding before using TLS termination. Local Expo CORS is development only. Production SMTP verification, data protection key persistence, distributed throttling and operational security review remain deployment work.

### Finance API

All routes below require authentication. Prefix paths with /api/v1. Use integer PHP centavos and basis points (300 means 3%). Amount fields accept at most 1,000,000,000,000 centavos. Rates range from 0 to 10,000 bps. Use descriptive aliases only, never bank credentials, payment identifiers or security codes. Unknown resource fields are rejected.

| Collection | Example POST or full PUT body |
| --- | --- |
| /accounts | `{"name":"Daily card","type":"credit","balance":2800000,"limit":3500000,"monthlyRate":300,"minimumDue":null,"cutoffDay":15,"dueDay":5}` |
| /accounts | `{"name":"Daily wallet","type":"wallet","balance":50000}` |
| /expenses | `{"name":"Lunch","category":"Food","amount":12500,"date":"2026-12-02"}` |
| /bills | `{"name":"Internet","amount":150000,"start":"2026-11-15","monthly":true,"paidMonths":["2026-11"]}` |
| /goals | `{"name":"Reserve","target":1000000,"saved":200000,"monthlyContribution":50000,"annualNetRate":200}` |

- POST returns 201 with Location and a record containing id, version, created, updated, currency and data. GET a collection with optional offset and limit (default 100, maximum 200). GET /collection/{id} reads one record.
- PUT /collection/{id}?version=1 replaces data and increments version. DELETE with the same query convention returns 204. Use the latest returned version. Invalid input returns 400, missing authentication 401, missing or other-owner IDs 404 and stale writes 409. Reload on conflict.
- Account types include credit, debit, bank, wallet and cash. Only credit accepts limit and monthlyRate (both required), optional minimumDue and optional day fields from 1 to 31. Record each pool of funds once. Debit and bank entries have independent balances.
- Bills begin in the start month. Set monthly false for one-off bills. Replace paidMonths to mark or unmark payments. Edits affect historical estimates. Unlinked expenses and bills leave balances unchanged. Linked postings update balances.
- GET /dashboard?month=2026-12 returns current liquid balances, debt, limits, available credit, utilization in bps, goal totals and planned contributions alongside the requested month's billed, unpaid, spending and category totals. Spending covers expenses only. Available credit can be negative. Goals and credit never increase liquid totals.
- GET /debt?budget=500000&method=avalanche uses up to 50 outstanding cards. Also supports snowball. POST /api/strategy/debt retains the original stateless contract. Both reserve known minimums, model missing minimums as zero and flag their IDs. Check actual statements. Estimates assume fixed rates, interest before payments and no new debt for up to 600 months.
- GET /goals/{id}/projection estimates months, interest, deposits and ending balance. Assumes constant net annual rate, monthly compounding and capped month-end deposits. Check reached at the 600-month horizon. Contributions are plans, not transfers.
- GET /catalog accepts optional type (credit or wallet) and q (name substring). Static directory checked 2026-12-28 using [BPI](https://www.bpi.com.ph/personal/cards/credit-cards/bpi-blue-mastercard), [Maya](https://www.maya.ph/) and [GCash](https://www.gcash.com/). No live rates, underwriting or approval promises.

### Remaining limits

The dashboard reads the owner's history into memory. Larger histories will need indexed date fields and database aggregation. Application validation governs JSONB fields. Manual transactions do not reconcile balances. Bill edits affect historical totals. Card history is editable with the account. No comprehensive immutable ledger, statement import, single-device revocation or live provider synchronization.

## Current integration pass

See [test results](TEST_RESULTS.md) for the latest checks. Calendar.cs adds derived events, versioned reminder CRUD and owner-only export. Postings.cs implements atomic linked transactions with EF concurrency tokens. Finance.cs extends the existing resource DTOs and dashboard. The existing InitialIdentity, FinanceEntries and ProductDirectory migrations suffice. No application database migration or reset was performed. Retain older API examples above for compatibility.

Outstanding work includes audited reversals, immutable statement history, automatic reconciliation of funding accounts for bill and card payments, normalized references for account links and retention controls.

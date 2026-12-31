# Marketplace expansion

- [x] Diagnose missing catalog migration and split data sources
- [x] Check issuer listings and separate uncertain availability
- [x] Import and verify initial database coverage
- [x] Apply supplemental issuer review
- [x] Apply latest benefit evidence
- [x] Verify Explore discovery, comparison and bookmark persistence
- [ ] Resolve remaining issuer and benefit questions in [the research queue](MARKETPLACE_REPORT.md)

# MVP checklist

- [x] Review existing routes, migrations, screens and docs
- [x] Calendar API and event storage
- [x] Calendar screen implemented
- [x] In-app reminders and native scheduling code
- [ ] Native permission and delivery verification
- [x] Verify linked postings
- [x] Income, overview and export
- [x] Isolation and persistence checks
- [x] Build, security and mobile review

## Feature status

| Area | Classification | Evidence or remaining scope |
| --- | --- | --- |
| Registration, login, logout, refresh, empty settings and Overview | Completed and tested | Identity, PostgreSQL and Edge checks in TEST_RESULTS.md |
| Confirmation, reset and CSRF with simulated mail | Completed and tested | Production-mode in-memory tests |
| Profile, password change and session storage | Implemented but not fully tested | Display name, confirmation fields, visibility and change-password UI. Verify device storage, SMTP and real expiry |
| Overview | Partially implemented | Synced balances, income, net worth, spending, goals, reminders and scenario cash. No historical net worth series |
| Accounts and cards | Partially implemented | CRUD, last four, network, statement amount, manual payment history, zero-balance archive and yield estimates. Missing full statement, fee and adjustment history, colors, notes, bank subtypes and tiered yield rules |
| Strategy | Partially implemented | Comparison, custom ordering and scenario extras in TypeScript. API supports avalanche and snowball only. No fee-aware optimization |
| Goals | Partially implemented | Contributions from balance edits, dates and projections. Missing linked accounts, priority and status controls |
| Linked transfers and card purchases | Completed and tested | Versioned posting API tests for balances and spending. Manual UI checks remain |
| Bills and transaction management | Partially implemented | One-off and monthly bills, paid months, log-only or linked entries, monthly search and sorting. No arbitrary transaction range, automatic funding for bills or posted-entry reversals |
| Calendar | Partially implemented | Range endpoint, recurring events, month grid, agenda, filters, paid action and projection. Links open modules. Manual plans stay pending and future scenarios reuse current cash |
| Reminders and export | Implemented but not fully tested | Owner-filtered export tested. Verify downloads, sharing, OS permissions, rescheduling and delivery |
| Marketplace | Partially implemented | Tested Explore, managed imports, favorites, filters and details. See MARKETPLACE_REPORT.md for unresolved market coverage. |
| Currency and settings | Partially implemented | PHP only. User-specific profile, preferences, budget and reminder timing |
| Signed Android and iOS installation | Blocked | Requires approval for builds and signing, physical devices and applicable developer accounts |
| Account deletion workflow, remote push and net worth snapshots | Not started | No destructive operations or external delivery infrastructure |
| Cross-platform UX | Partially implemented | Desktop smoke and bundle checks passed. Test device sizes, keyboard, accessibility and dark mode |

## Change inventory

Existing work included Identity, the finance repository, versioned JSONB storage, catalog, migrations, calculator screens and basic tests. This pass extended that work in place. New implementation files are backend/FinPilot.Api/Calendar.cs and Postings.cs, src/app/calendar.tsx, src/screens/calendar.tsx, src/domain/calendar.ts, src/data/alerts.ts and tests/web-smoke.mjs.

Updated backend/FinPilot.Api/Finance.cs, backend/FinPilot.Tests/PostgresTests.cs, src/data/{auth.tsx,client.ts,remote.ts}, src/domain/{finance.ts,models.ts}, src/ui/shell.tsx, all eight existing src/screens files, tests/{api-smoke.mjs,settings.test.ts,tracking.test.ts}, app.json, eas.json and both npm manifests. Documentation changes cover README, docs/architecture, API_DOCUMENTATION, BACKEND_PROGRESS, FRONTEND_PROGRESS, DEVELOPMENT_PROGRESS, SECURITY_REVIEW, TEST_RESULTS and MOBILE_SETUP. The prior MVP pass added no migration. The Explore upgrade adds Marketplace, CatalogReview and ProductTerms.

Next prioritize auditable posting corrections, bill and card funding, statement history and private device QA. See TEST_RESULTS.md for exact coverage.

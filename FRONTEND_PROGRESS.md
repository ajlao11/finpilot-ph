# PUNDO frontend checklist

## Integrated

- [x] An authentication boundary in the root Expo Router layout gates every route, including direct links. Login, registration, resend, forgotten password and reset modes share one form. A confirmation link completes verification through Identity.
- [x] Development web keeps bearer tokens in memory. Native builds use [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) for the token pair. Production web uses same-origin cookies. Refresh is shared across simultaneous 401 responses, followed by one retry. Sign-out requires server access and revokes all devices.
- [x] FinanceProvider loads the current owner's paginated records, writes one edit at a time, then reloads authoritative data. Failed or conflicting writes prompt a reload. Invalid payloads show an error and may require re-entering the form. No legacy AsyncStorage reads, import, overwrite or cleanup. No offline edits.
- [x] Overview, Accounts, Strategy, Savings, Bills and Settings use the authenticated store. Calculations render locally from synced records. Both Explore tabs use the same managed API response. Filtering precedes visible 12-item pages. See MARKETPLACE_REPORT.md for verified coverage. Catalog management is API-only.
- [x] Money is integer PHP centavos. Rates are basis points. Estimates round to the nearest centavo. Calendar defaults use Philippine time (UTC+8). Billing reminders clamp to month end. Goal dates are targets and do not change the assumed contribution. Card payments reduce debt, and users update the funding balance separately.
- [x] Twenty-three Node tests passed, TypeScript passed, and web export completed. The PostgreSQL test exercised the actual TypeScript transport and repository via Node. This covers network behavior separately from UI gestures.

## Device checks still required

1. Start the API as described in README. Run `npm start` and use the SDK-compatible Expo Go client or rebuild a development client after installing SecureStore.
2. Android emulator defaults to http://10.0.2.2:5080. The iOS simulator defaults to http://localhost:5080 on a Mac running the API. On Windows use a physical iOS device or a separate Mac. For actual devices set EXPO_PUBLIC_API_URL to a reachable trusted HTTPS endpoint before starting Expo. Do not put credentials in this variable. Do not disable platform transport protections.
3. Test keyboard and safe-area behavior, narrow and desktop navigation, direct links, account creation, edits, conflicts, empty accounts and sign-out. Check that device restart restores a valid session and that a revoked session clears on the next authenticated request. Verify that switching users never displays records from the previous owner.
4. Serve dist and /api under a single HTTPS origin for a production browser test. Verify cookie expiry, logout across tabs, CSRF rejection, deep link fallback and email links. Do not use the Expo development server as a production proxy.

Physical Android/iOS builds and broad interactive browser testing remain outstanding. Headless Edge covered login, Overview and Calendar. No automated legacy data migration, custom product administration screen, background sync, notifications or password manager integration testing was performed.

## Current interface

Calendar follows Overview and uses the authenticated date-range endpoint. Bills supports one-off and monthly schedules, transaction search and linked postings. Settings manages display name, reminder window, repayment preference, password and owner-only exports. Native alerts require an explicit scheduling action. Strategy compares custom order, avalanche and snowball with scenario extras. Explore opens the server directory and bookmarks managed products. Review [coverage and gaps](DEVELOPMENT_PROGRESS.md) before release.

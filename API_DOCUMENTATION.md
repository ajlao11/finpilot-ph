# PUNDO API

The development origin is http://localhost:5080. Use HTTPS outside local development. Send JSON with Content-Type application/json. Every client sends `X-FinPilot: 1` on writes. Production rejects missing headers with 403. Keep production CORS disabled and serve web and API from the same origin. This follows the [custom request header CSRF pattern](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#employing-custom-request-headers-for-ajaxapi). The frontend includes X-FinPilot-User after identification to detect a changed browser account. Ownership always comes from authenticated Identity claims.

## Identity

| Method and path | Contract |
| --- | --- |
| GET /health | Public process status |
| POST /api/auth/register | email, password. Development permits sign-in without verification by default |
| POST /api/auth/login | email, password. Returns opaque accessToken, expiresIn and refreshToken. Append ?useCookies=true for cookie mode |
| POST /api/auth/refresh | refreshToken. Replace both bearer tokens |
| GET /api/auth/me | Authenticated id and email |
| POST /api/auth/resendConfirmationEmail | email |
| GET /api/auth/confirmEmail | Follow the generated email link with userId and code |
| POST /api/auth/forgotPassword | email. A confirmed account receives a reset code |
| POST /api/auth/resetPassword | email, resetCode, newPassword |
| POST /api/auth/logout-all | Revokes all sessions and clears application cookies. Returns 204 |

Use Authorization Bearer with an opaque access token or use cookies. Production cookies are Secure, HttpOnly and SameSite Strict with an eight-hour fixed lifetime. Bearer lifetime is 15 minutes, refresh lifetime seven days. Identity routes use a per-process IP rate limit of 30 per minute. Session revocation and password resets invalidate the security stamp.

## Finance

[Resource payload examples, pagination and error responses](BACKEND_PROGRESS.md#finance-api) apply to /api/v1/accounts, /bills, /expenses, /goals and /events. Each collection accepts GET and POST. Items accept GET, PUT and DELETE at /{id}. PUT and DELETE require ?version=N. Submit only the data object. The server returns id, version, timestamps, currency and data. Amounts are integer PHP centavos and rates are integer basis points. All financial fields use PHP. Unknown fields are rejected.

| Resource | Additional data fields |
| --- | --- |
| accounts | institution, naffl, annualFee (nullable), points, payments (array of amount and YYYY-MM-DD date), annualRate and taxRate. The name is a product label or nickname. For a recorded payment send the reduced balance and appended history in one PUT |
| bills | category, dueDay (1–31). start is a date and paidMonths contains YYYY-MM strings |
| expenses | kind defaults to expense. transfer entries never count toward income or spending |
| goals | targetDate is optional YYYY-MM-DD |
GET /api/v1/settings returns one authenticated owner's record with version and data. First access creates monthlyDebtBudget and monthlyIncome of zero and theme system. PUT /api/v1/settings?version=N replaces these three fields and returns the updated record. No pagination, owner ID, POST or DELETE is needed. A 404 indicates a route or server version problem.

GET /api/v1/dashboard?month=YYYY-MM returns current balances with requested month activity. spending and categories cover expenses only. totalSpending and allCategories also include paid bills. annualGrossInterest and annualNetInterest use simple annual rates on constant balances, rounded in decimal arithmetic before and after tax.

GET /api/v1/debt?budget=500000&method=avalanche and GET /api/v1/goals/{id}/projection use owned records. POST /api/strategy/debt accepts accounts (id, balance, monthlyRate, minimumDue), budget and method (snowball or avalanche). Fixed minimums, rates, interest before payment and no new borrowing are assumed. Unknown minimums are flagged and modeled as zero. A plan may stop as insufficient or hit 600 months. Savings compounds monthly before capped contributions.

## Product directory

Authenticated GET /api/v1/catalog returns the shared product details with optional type and q (provider or product substring). The wrapper checkedDate is null because individual records carry verification dates. GET /api/v1/products optionally filters by type and returns managed records with id, version, type, provider and details. Only server-configured administrators can POST /api/v1/products or PUT and DELETE /api/v1/products/{id}?version=N. Set CatalogAdmins__0 to a trusted Identity ID, then use indices 1, 2 and so on. The default allows no administrators.

Send name, provider, type (credit, bank or wallet), source (official HTTPS URL), verified (YYYY-MM-DD or null) and conditions. Optional fields are annualFee, rewards, cashback, travel, eligibility, advantages, disadvantages, baseRate, promoRate and balanceLimit. Leave unverified facts null. Administrators must verify official sources and dates manually. No eligibility or approval is implied.

## Configuration

- ConnectionStrings__DefaultConnection supplies PostgreSQL configuration through a protected secret store.
- Mail__Host, Mail__Port (default 587), Mail__User, Mail__Password, Mail__From and Mail__PublicOrigin configure SMTP with STARTTLS and the trusted public HTTPS API origin. Supply an origin without a path. Production requires confirmed email. Configure all values before signup. Mail__RequireConfirmation=true enables the same policy in development. Without development mail configuration no messages are delivered. Use a simulated inbox for testing.
- EXPO_PUBLIC_API_URL sets the development or native API origin without a trailing slash. Production web always calls the same origin. Native release builds require HTTPS.
- FINPILOT_TEST_POSTGRES=1 opts into the isolated integration test described in README. Never give the runtime database role database-creation privileges in production.

## Authenticated additions under /api/v1

- GET /calendar?from=2028-02-01&to=2028-02-29 takes inclusive ISO dates up to 366 days apart. Each result has id (source ID), source, date, name, category, amount (nullable centavos) and status. Recurrences clamp the original day each month. Card dates are estimates. Paid months suppress overdue status. Manila defines today.
- /events uses the resource contract above. Required fields are name, start (ISO date), category (custom, subscription, fee, income or saving) and repeat (once, monthly or yearly). Amount is optional. Updates and deletes affect the whole series.
- GET /export returns only the caller's finance entries including archived records as kind, id, version and data. It excludes Identity credentials and shared products.
- POST /postings accepts entry (expense fields including kind, accountId and for transfer only destinationId), version (source account version) and destinationVersion (required for transfers). Use positive amounts dated no later than today. An expense debits cash or adds card debt. Income credits cash. Transfers require distinct non-credit accounts. Returns the expense resource. Invalid amounts or insufficient funds return 400, missing or foreign accounts 404 and stale versions 409. Reload after uncertain writes. Posted entries reject edits and deletion. Ordinary POST /expenses supports expense, income or transfer without account IDs and never changes balances.
- Dashboard adds netWorth, income and savings. Savings means logged income less expenses and paid bills. Settings accepts optional displayName, reminderDays (0, 1, 3, 7), strategy (avalanche or snowball) and favorites (managed product IDs).
- Accounts accept network, lastFour (four ASCII digits), statementBalance and archived (zero balance only). Goals accept contributionStart and contributions (ISO date and signed amount pairs). Existing JSON payloads remain readable.
- POST /api/auth/manage/info uses Identity oldPassword and newPassword for password changes. Reauthenticate after success.

## Maintaining Explore

GET /api/v1/products returns the entire authenticated collection. The client sorts and filters before paging. Reopen Explore or press Refresh after an update.

POST /api/v1/products/import is restricted to catalog-admin. Supply a JSON array of 1 to 1,000 ProductInput objects, using the same fields as individual POST. Validate the whole batch before inserting. The endpoint returns inserted and skipped counts. Existing rows and repeated natural keys are skipped. The unique PostgreSQL index uses type plus case-insensitive provider and name with whitespace removed. Different spelling, punctuation or aliases need editorial review. A migration stops on pre-existing conflicts instead of merging potentially bookmarked IDs.

For existing records, fetch the current version, edit the full details object and PUT /api/v1/products/{id}?version=N. A 409 requires reloading before retrying. Change status to legacy or discontinued to preserve bookmark links. Do not delete and recreate products to update terms. PUT retains the ID. Neither API operation requires a deployment.

Required fields are name, provider, type (credit, bank or wallet), HTTPS source and nonempty conditions. Set status to active, legacy, discontinued or unverified (default). All except unverified require verified as an ISO date no later than today in Manila. checked can separately record an inconclusive check. Use null for unknown values.

- Common optional attributes include category, termsSource, benefitSource, applicationUrl, eligibility, advantages, disadvantages, fees, promotion and promoEnd. All URLs must use HTTPS.
- Card details include network, tier, annualFee, supplementaryFee, waiver, minimumIncome, rewards, redemption, cashback, lounge, travel, insurance, foreignFeeBps, installments, dining and shopping.
- Deposits and wallets support baseRate, promoRate, minimumBalance, balanceLimit, crediting and depositInsurance. Include promotion conditions with a promotional rate. Never convert temporary promotions into standard rates.
- Money is PHP centavos. Rates are basis points. Use text for foreign-currency fees or monthly billing if there is no confirmed annual PHP amount. First supplementary pricing can differ from subsequent cards.
- Versioned source files in backend/FinPilot.Api/Catalog are frozen migration inputs. The benefits file contains partial corrections, not an import request. For another database, apply the EF migrations in order instead of replaying the initial snapshot over newer data.

### Explore artwork

Catalog administrators can include these optional fields together in the product details on create, import or update.

| Field | Value |
| --- | --- |
| `imageUrl` | Stable HTTPS URL of the authorized card artwork or provider logo |
| `imageAlt` | Descriptive alternative text, 1 to 300 characters |
| `imageSource` | HTTPS provenance page linked from details and comparisons |

Use only assets cleared for display in PUNDO. Prefer an approved static host without tracking parameters. The [bundled provider logos](EXPLORE_IMAGES.md) load locally by exact URL match. Clients fetch other URLs directly. Keep permission records with the catalog review. The source link alone does not establish reuse rights.

Imports skip existing products. For an existing listing, send the complete details with the three fields to `PUT /api/v1/products/{id}?version={version}` using its current version. To remove the image, clear all three fields together. Missing or failed artwork displays the PUNDO text placeholder.

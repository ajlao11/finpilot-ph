# PUNDO

**Grow at your own pace**

Open **Help & User Manual** on the sign-in screen or in Settings. See the [quick start](docs/QUICK_START_GUIDE.md), [user manual](docs/USER_MANUAL.md), [printable PDF](docs/USER_MANUAL.pdf) and [coverage report](docs/HELP_VALIDATION.md).

See [the brand and component guide](BRANDING.md).

PUNDO is an authenticated manual finance tracker for Expo web, Android and iOS. It uses Expo Router, TypeScript, ASP.NET Core Identity, .NET 10, EF Core and PostgreSQL 17. New accounts start empty. The app leaves any previous AsyncStorage workspace untouched and does not import it.

## Local development

Use Node 24, the .NET 10 SDK, dotnet-ef 10 and a running PostgreSQL 17 instance. Run these commands from the repository root in PowerShell. Use only synthetic data over development HTTP.

1. Run `npm ci`. Check `docker exec finpilot-postgres pg_isready` if using the existing development container.
2. Supply `ConnectionStrings__DefaultConnection` privately or configure `ConnectionStrings:DefaultConnection` in the API project's .NET user secrets. The existing development target is localhost port 15433, database finpilot. Keep credentials out of source, command history, Expo variables and screenshots.
3. Review the migration SQL and verify the selected database before applying it. Back up existing data first. Skip the update when the schema is already current.

    ```powershell
    $env:ASPNETCORE_ENVIRONMENT = "Development"
    dotnet build backend/FinPilot.Api -c Release
    dotnet ef migrations script --idempotent --project backend/FinPilot.Api --configuration Release
    dotnet ef database update --project backend/FinPilot.Api --configuration Release
    dotnet run --project backend/FinPilot.Api -c Release
    ```

4. Check [health](http://localhost:5080/health). Restart any older API already using port 5080 before starting the updated version. The health response reports process availability only.
5. In another terminal run `npm run web` and use http://localhost:8081. Register a test account, sign in and create a record. Development web sessions end on refresh. Confirm the record reappears after signing in. Use Settings to sign out everywhere.

## Features and scope

- Overview shows debt, available credit, utilization, liquid balances and spending. Never count unused credit or savings goal balances as additional cash.
- Calendar expands bills, card reminders, savings and custom events. Overview shows the selected reminder window. See Settings for opt-in local notifications and private JSON export.
- Accounts supports cards, banks, wallets, cash, fees, reward points, statement reminders and credit payment history.
- Strategy compares avalanche and snowball. Minimums, interest and payoff dates are estimates. Confirm actual issuer statements.
- Savings supports target dates, emergency funds and monthly contribution projections.
- Bills tracks monthly obligations, paid months, expenses and transfers. Transfers and card payments are excluded from spending. Avoid entering a paid bill again as an expense. Choose Log only or post directly to an account. Linked postings update balances and are permanent. Bill and card payments still need manual funding balance updates.
- Explore uses the authenticated [Philippine product marketplace](MARKETPLACE_REPORT.md) with saved favorites, filters and comparison. Apply all catalog migrations and restart the API after upgrading. Verify terms with providers. No bank connections, underwriting or live market feeds.

## Verification

    npm test
    npm run typecheck
    npm run build:web
    dotnet test backend/FinPilot.Tests -c Release

The PostgreSQL integration test is opt-in. It requires Node and permission to create a database on localhost port 15433. Each run creates and retains a fresh finpilot_test_ database. It never updates the configured application's database.

    $env:FINPILOT_TEST_POSTGRES = "1"
    dotnet test backend/FinPilot.Tests -c Release
    Remove-Item Env:FINPILOT_TEST_POSTGRES

## Runbooks

- [MVP status](DEVELOPMENT_PROGRESS.md), [verification](TEST_RESULTS.md), [security review](SECURITY_REVIEW.md) and [device setup](MOBILE_SETUP.md)

- [API contracts and configuration](API_DOCUMENTATION.md)
- [Backend architecture, migrations and test results](BACKEND_PROGRESS.md)
- [Frontend, mobile setup and remaining checks](FRONTEND_PROGRESS.md)

The production web export in dist requires HTTPS, SPA fallback and a same-origin /api proxy. Configure mail delivery and the public HTTPS origin before enabling real signups. Review the security checklist before using sensitive data.

## Package a real Android app

Only after approval for cloud building, signing and possible fees, configure a trusted HTTPS API origin for the preview environment as described in MOBILE_SETUP.md.

    npx eas-cli@latest login
    npx eas-cli@latest build:configure
    npx eas-cli@latest build --platform android --profile preview

The profile requests an APK for internal distribution. EAS requires an Expo account, project linking and signing setup; change the placeholder identifiers com.finpilotph.app in app.json to your own unique identifiers before publishing. EAS may assign and write a project ID. For iOS native builds, Apple signing and the applicable Apple developer/distribution requirements are still needed. No APK or signed iOS build is supplied here.

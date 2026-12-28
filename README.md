# FinPilot PH

A Philippine personal finance starter app for web, Android and iOS, using a shared React Native + Expo TypeScript frontend. The MVP works without an account, API server or database. A separate ASP.NET Core .NET 10 stateless planning API is included as a starting point for backend development.

## Quick start (Windows / VS Code)

Install Node.js 24 and Git. Use the matching Expo Go version if available for your device.

Open PowerShell in the folder containing package.json:

    npm ci
    code .
    npm run web

To launch the Expo dev server for Android/iOS as well:

    npm start

Install **Expo Go** on your phone and scan the QR code (phone and PC on same Wi-Fi; Windows firewall must allow the development server). Expo Go must support the project's Expo SDK 58. If the installed Expo Go version does not match, use a compatible client or a development/internal build. For network issues, try npx expo start --tunnel (may require extra setup). Use npm run android for an Android emulator or connected device. On Windows, local iOS simulator builds are unavailable; use Expo Go on a physical iPhone or EAS cloud build.

## What's included

- Dashboard: debt, limits, available credit (not cash), utilization, account balances, bills, savings and payoff projection.
- Accounts: create, edit and remove credit/debit cards, bank accounts, wallets and cash; track rates, cutoff dates, minimums and annual fee waivers.
- Credit card strategy: configurable repayment budget, avalanche/snowball methods, per-card allocations, monthly interest estimates, cutoff reminders.
- Savings: editable goals, balances, monthly contributions, optional net interest assumptions and projections.
- Bills & spending: recurring bills, per-month paid state, one-off expenses, month navigation and category breakdown.
- Explore: searchable, source-linked starter directory of Philippine credit cards with pros/cons and two-card comparison; bank savings rates and illustrative interest calculator.
- Settings: light/dark/system theme, income, reset/remove demo data.
- Persistent manual data using AsyncStorage; separate state per browser/app install.

The first launch uses **demo values** (UnionBank Rewards 35k limit/28k outstanding, RCBC Flex 18k limit/zero balance, 5k monthly repayment) and example bills/savings. Change or clear them via Settings. No card numbers, credentials, names of users, or bank integrations.

## Structure

    FinPilot/
    ├── src/app/                Expo Router screens
    ├── src/screens/            Feature screens
    ├── src/ui/                 Shared components, layout, themes
    ├── src/domain/             Types, money and calculation functions
    ├── src/data/               Local persistence, demo data, sourced catalog
    ├── tests/                  Node TypeScript financial unit tests
    ├── backend/FinPilot.Api/    .NET 10 Minimal API scaffold
    ├── docs/                   Architecture and roadmap
    ├── eas.json                Internal Android APK and production build profiles
    └── .github/workflows/ci.yml

## Run the optional backend

Install the .NET 10 SDK. In another terminal:

    dotnet run --project backend/FinPilot.Api

- Health: http://localhost:5080/health
- POST /api/strategy/debt: centavo amounts and rates in basis points; see the included .http request file.
- The frontend currently calculates locally and does **not** call the API. It does not sync across devices.
- API accepts a stateless planning request, never stores accounts and intentionally has no database/auth setup. Do not expose it on the public internet before security hardening.
- Add EF Core/PostgreSQL and authenticated, per-user persistence later, as described in docs/architecture.md.

## Package a real Android app

When ready to install a standalone preview app (rather than Expo Go):

    npx eas-cli@latest login
    npx eas-cli@latest build:configure
    npx eas-cli@latest build --platform android --profile preview

The profile requests an APK for internal distribution. EAS requires an Expo account, project linking and signing setup; change the placeholder identifiers com.finpilotph.app in app.json to your own unique identifiers before publishing. EAS may assign and write a project ID. For iOS native builds, Apple signing and the applicable Apple developer/distribution requirements are still needed. No APK or signed iOS build is supplied here.

## Checks

    npm test
    npm run typecheck
    npm run build:web
    dotnet build backend/FinPilot.Api

Web export goes to dist/. Host with SPA history fallback to index.html for deep links. No automatic PWA installation is configured.

## Start your own GitHub repository

The source archive excludes .git, dependencies, build outputs, keys and credentials. In an extracted copy:

    git init -b main
    git add .
    git commit -m "Initial FinPilot PH MVP"

Create an empty **private** repo on GitHub, then:

    git remote add origin https://github.com/YOUR-USERNAME/finpilot-ph.git
    git push -u origin main

Remove or replace the personalized demo data if you plan to publish the starter publicly. If you use the repo in production, implement authentication, encrypted storage, data backup and robust privacy controls first.

## Important limitations

This is a development starter, not a production banking app. Do not enter sensitive financial identifiers. Data is stored locally in unencrypted AsyncStorage. Billing and expense logs do not automatically reconcile account balances. Recurring bill edits change historical estimated amounts (an immutable transaction ledger is the next step). Goals are not additional assets, and debit/bank entries representing the same funds should not be duplicated. Monthly repayment projections assume no new debt, fixed entered minimums, monthly interest on starting balances and payment after interest. The actual statement balance may differ. Savings projections assume constant estimated net rates and monthly compounding; marketplace annual rates are gross and do not promise returns. Catalog is a static curated snapshot, with issuer sources checked December 28, 2026; not live or exhaustive.

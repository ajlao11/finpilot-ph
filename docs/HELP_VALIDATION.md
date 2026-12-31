# PUNDO Help Center and manual review

Version 1.0.0 · 31 December 2026

The [feature inventory](FEATURE_INVENTORY.md) maps the audited screens to 28 articles across seven topics. Start with the [quick start guide](QUICK_START_GUIDE.md), [full Markdown guide](USER_MANUAL.md) or [illustrated PDF](USER_MANUAL.pdf).

## Coverage

| Requested areas | Where to look |
| --- | --- |
| 1–4, 33 | Getting started covers registration, recovery, desktop and mobile navigation, number formats and first entries. |
| 5, 25 | Overview and monthly reports explain cash, debt, income, spending, category totals and estimates. |
| 6–12 | Money and accounts plus Strategy cover card details, statements, minimums, interest, utilization, repayments, bank and wallet balances, deposits, withdrawals and transfers. |
| 13–17 | Savings and Bills cover goal contributions, income, expenses, recurring and one-time bills, posting, corrections and deletion limits. |
| 18–20 | Calendar, events, forecasts and alerts cover recurring dates, filters, device permissions and schedule refresh. |
| 21–24 | Explore covers product search, filters, pagination, favorites, details, comparison, interest estimates and limitations of provider information. |
| 26–32 | Settings and privacy covers JSON, profile, themes, preferences, notifications, password changes and ending sessions. |
| 34–36 | Support covers troubleshooting, common questions and definitions. |

## Review and verification

- Compared input labels, field rules, defaults, saves, confirmations and calculation assumptions with the screens, local calculations and API validation. The guide separates recorded values from plans and estimates.
- Reviewed all eight 1280 × 900 Edge screenshots. They show the current light interface and fictional demo records. Sign-in, account email and credentials are excluded. The examples include a ₱2,000 balance against a ₱10,000 limit and a separate ₱8,000 bank balance.
- TypeScript, 30 frontend tests and the web production export passed. Android and iOS JavaScript bundles exported. The .NET Release build and six tests passed against an isolated database, including authenticated browser checks.
- Browser coverage includes opening help before login and from mobile Settings, search and empty results, illustrated articles, related links, returning to contents, closing help, dark and light appearance, and 390 px and 1366 px layouts. Accessible text, control names, input labels, keyboard focus and image captions were reviewed. This is not a full accessibility certification.
- The browser print check requires all eight images to decode, all contents and related links to resolve, and 30 A4 pages including the cover and contents. The printed document contains static examples only. Other print services may paginate differently.

## Limits and maintenance

No known user-facing module was left out. Physical device notifications, native print dialogs, live email delivery, screen-reader behavior and external provider sites were not tested end to end. The Android and iOS apps need a build including Expo Print. Native print options depend on the operating system. The current app has no separate bank link, automatic payment, custom report builder, or JSON restore screen.

Edit `src/help/manual.ts` for shared article text. Run `npm run docs:manual` to regenerate the Markdown files. The frontend tests detect stale Markdown. The eight captures are in `docs/screenshots`; the asset map is in `src/help/images.ts`.

To update illustrations, use the opt-in isolated Edge and PostgreSQL integration test described in the README with `FINPILOT_EDGE` pointing to Edge and `PUNDO_GUIDE_SHOTS=1`. Review the synthetic captures, rebuild the web export, and run the same test with `PUNDO_GUIDE_PDF=1` to regenerate the PDF. The proof uses the actual Help Center print view. Do not supply a personal account or capture production screens.

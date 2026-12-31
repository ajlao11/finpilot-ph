# PUNDO feature inventory

Audit of the 1.0.0 user interface on 31 December 2026, before writing the manual. Each row maps a surface to its planned article IDs. The public manual covers the personal workspace, not API administration.

| Surface | Controls, results and limits | Articles |
| --- | --- | --- |
| Login and session | Sign in, create, show/hide, email verification and resend, request code, reset, confirmation, rate limit and session notices | access, recovery, security |
| Shell, store and empty states | Desktop navigation, phone bar and gear, PHP, loading, reload, save errors, account switch, first account | start, navigation, problems |
| Overview | Net worth, balances, limit, utilization, monthly income, surplus, spending, chart, reminders, forecast, five recent transactions, next action and shortcuts | overview, forecast |
| Accounts | Credit, bank, debit, wallet and cash forms, names, last four, balances, rates, tax, yield, edit, cancel, archive confirmation | accounts, cards, interest |
| Card details | Statement, minimum, cycle, due day, network, points, fee and lifetime waiver, utilization, dated payments and history | cards, payments, interest |
| Strategy | Base and extra budgets, avalanche, snowball, custom priority, comparisons, unknown minimums, horizon, expanded schedule, billing guidance | strategy |
| Savings | Create, update and remove, targets and dates, contribution history, yield, completion and required deposit estimates | goals |
| Bills | Month controls, planned, unpaid and actual summaries, categories, monthly/once, paid and undo, edit/delete | bills, reports |
| Transactions | Income, expenses, transfers, log only, permanent postings, source/destination, edit/delete, search, sort, load more | entries, transfers, reports |
| Calendar | Month arrows, Today, date, dots, filters, agenda, payments, activities, source links, paid action, retry, cash table | calendar, forecast |
| Calendar editor | Category, date, amount, repeat, add, reset, cancel, edit and remove series | events |
| Explore | Tabs, search, filter controls, reset, refresh, page controls, fee groups, rates, calculator, availability, product images and source links | explore, rates, compare |
| Details and comparison | Compare two, remove, clear, close, favorite, unfavorite, favorites only, terms, stale data, application and artwork links | compare |
| Settings | Display name, appearance, lead days, device scheduling/cancellation, repayment default, income, email, password, JSON export, sign out everywhere | preferences, alerts, export, security |
| Android, iOS and web | Compact navigation, sharing, platform permissions, email dependency, no live banking, no offline guarantee | navigation, alerts, export, problems, faq |
| Reader support | Help, topic search, contents, related pages, print, examples and definitions | start, problems, faq, glossary |

## Implementation checked

Reviewed the Expo routes, shell, shared controls, all screens including product details and grid, data and alert handlers, domain calculations, catalog and authenticated integration tests. Previous design notes describe future features. The current screens and tested behavior take priority. A scheduled reminder is separate from a payment, a goal is separate from a balance, and Explore is separate from personal accounts.

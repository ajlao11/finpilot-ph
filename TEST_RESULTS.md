# Verification on 2026-12-31

| Check | Result |
| --- | --- |
| npm test | 18 passed, 0 failed |
| npm run typecheck | Passed |
| npm run build:web | Exported dist |
| dotnet restore backend/FinPilot.Tests | Passed |
| dotnet build backend/FinPilot.Api -c Release | Passed with zero warnings and errors |
| dotnet ef migrations has-pending-model-changes --project backend/FinPilot.Api --configuration Release --no-build | No changes |
| dotnet test backend/FinPilot.Tests -c Release with PostgreSQL and Edge enabled | 6 passed, 0 skipped |
| npx expo export --platform android --platform ios with temporary output directory | Both Hermes bundles exported |

Run the web build before the browser test. In PowerShell with the README test database permissions use

    $env:ASPNETCORE_ENVIRONMENT="Development"
    $env:FINPILOT_TEST_POSTGRES="1"
    $env:FINPILOT_EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
    dotnet test backend/FinPilot.Tests -c Release
    Remove-Item Env:FINPILOT_TEST_POSTGRES, Env:FINPILOT_EDGE

The opt-in test creates a new finpilot_test_ database per attempt and retains it. It asserts PostgreSQL 17, applies migrations and checks none are pending. An initial sandbox test-host timeout required an approved external run. During development the smoke harness reused a closed anonymous client and tried to bind two hosts to one port. Both test setup errors were corrected.

The Node API smoke checks concurrent first settings reads, empty dashboard, stale writes, two-user isolation for direct reads, updates, deletes, postings and exports, login and refresh, logout, product authorization, calendar clamping, transfer balances, insufficient funds, replay rejection, card spending and archive behavior. After sign-out a new client reads the saved records. After requesting host shutdown a fresh application host reads an edited event through EF. This checks persistence across service instances. A full process restart and second interactive verification of every record remain outstanding.

The Edge smoke uses a fresh temporary profile and loopback proxy, registers synthetic credentials through the API, signs in through the exported UI and checks empty Overview and Calendar. Production cookie flags, confirmation, CSRF and reset are covered separately by the in-memory ASP.NET tests. No live SMTP, signed app, device notification or production proxy tests. See [security review](SECURITY_REVIEW.md).

## Marketplace regression pass

On 2026-12-31, 23 Node tests passed. The Edge scenario now continues through both Explore tabs, checks all card and deposit/wallet IDs, narrows the list by provider and fee, checks a saved favorite through authenticated settings, opens details and comparison, and sorts by rate. PostgreSQL exercises admin-only writes, duplicate protection and reimports after edits. Build the latest web export before enabling FINPILOT_EDGE. See MARKETPLACE_REPORT.md for counts and limitations.

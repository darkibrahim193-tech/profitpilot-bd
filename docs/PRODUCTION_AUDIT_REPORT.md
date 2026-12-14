# ProfitPilot BD Production Audit Report

## Bugs fixed

### Campaign advertising omitted from net profit

- Root cause: campaign spend was used for ROAS but not deducted from overall
  net profit.
- Fix: each campaign has an **Include campaign spend in net profit** switch.
  On or legacy records deduct spend exactly once in Dashboard, Analytics,
  monthly trends, period summaries and Reports. Off means the same spend is
  already in order costs or Expenses and must not be deducted again.
- Date filters apply to campaign date consistently.
- Files: `src/domain/types.ts`, `src/domain/schemas.ts`,
  `src/calculations/finance.ts`, `src/features/analytics/analyticsLogic.ts`,
  `src/features/finance/dashboardLogic.ts`, `src/hooks/useDashboardData.ts`,
  `src/pages/Dashboard.tsx`, `src/pages/AdsCalculator.tsx`,
  `src/pages/Analytics.tsx`, `src/services/reportService.ts`.

### Partial delivery and partial return

- Root cause: finance logic understood delivered quantity, but order records,
  UI and stock reconciliation did not fully expose returned quantity.
- Fix: order items store delivered and returned quantities. Revenue, product
  cost, analytics and stock use delivered minus returned. Validation rejects
  returned greater than delivered or delivered greater than ordered.
- Repeated delivered status saves do not duplicate stock deduction; editing a
  delivered order reconciles the difference; full return restores net stock.

### Routing

- Audit result: the app already used `HashRouter`; no browser-history router
  remained. Production assets use relative `./assets/` paths and deployment
  creates `404.html`. Browser tests verify direct hash access, refresh, back
  and forward navigation.

### Branding

- Correction by DARK IBRAHIM: **@Hunter_1B4H14** is his personal Telegram
  username and is the correct contact. The app, README and changelog use
  https://t.me/Hunter_1B4H14. Developer credit remains **Created by DARK
  IBRAHIM**.

### Preview font assets

- Root cause: single-file preview CSS referenced external WOFF2 subsets.
- Fix: preview generation embeds the Latin Inter WOFF2 and removes other
  subset references. System-font fallback remains. Production GitHub Pages
  build keeps hashed local font assets under relative paths.

### Backup, CSV and validation

- Backup now includes app version and schema version while accepting older
  version-2 backups without those optional fields.
- Restore remains validate-first and transactional.
- CSV generation keeps PapaParse comma, quote and Unicode handling and adds
  spreadsheet-formula protection for strings beginning with `=`, `+`, `-`,
  `@`, tab or carriage return.
- Order, expense and advertising dates must use `YYYY-MM-DD`.

## Accounting verification

Automated case:

- Ordered 3, delivered 2, returned 1: net sold quantity 1.
- Revenue: ৳1,000.
- Product cost: ৳600.
- Order delivery/COD/ad allocation: ৳160.
- Order profit: ৳240.
- Global expenses: ৳200.
- Included campaign spend: ৳300.
- Final net profit: **-৳260**.
- Same case with campaign switch off because spend is already recorded
  elsewhere: final net profit **৳40**, with ৳300 reported as excluded.
- ROAS remains 1000 / 300 = 3.33 in both cases.

## Testing

- Unit/integration: 15 test files, 59 tests, all passed.
- Playwright: 8 desktop/mobile browser tests, all passed.
- Responsive overflow checks passed at 320, 360, 390, 430, 768 and 1280 px
  for Dashboard, Orders, Inventory, Analytics and Settings.
- Browser console/page errors in the responsive routing test: none.
- TypeScript/Vite production build: passed.
- Coverage percentage: not configured, so not claimed.

## GitHub Pages verification

- Vite base: `./`.
- Production script path verified as `./assets/...`.
- Hash routes work after direct access and refresh in browser tests.
- Deployment workflow tests, builds, creates `404.html`, uploads `dist` and
  deploys with GitHub Pages actions.
- No commit, push or public deployment was performed.

## Remaining issues

- No unresolved critical issue found in this audit.
- Business data remains browser-local and does not sync between devices; this
  is the intended static-app privacy model and is explained in Settings.
- Public deployment still requires DARK IBRAHIM's explicit upload approval and
  chosen release version.

## Production release re-audit

Additional verified gaps fixed after the first audit:

- Ads campaign records can now be edited in place instead of loading a record
  and accidentally saving a duplicate; month filtering was added.
- Dashboard now includes an advertising overview and recent activity from real
  orders, expenses and campaigns.
- Settings displays the application version.
- A tablet-width Settings overflow found by browser testing was fixed with
  responsive max-width/min-width safeguards.
- Report data loading accepts an injected database for isolated testing.
- An isolated end-to-end business scenario creates products, delivered and
  returned orders, an expense and a campaign, then verifies analytics,
  reports, CSV, stock, backup and restore in separate test databases.

Scenario verification:

- Revenue ৳2,250; product cost ৳1,300; order costs ৳270; global expenses
  ৳200; included campaign spend ৳300; final net profit **৳180**.
- ROAS 7.50.
- Earbuds stock 10 → 8; case stock 20 → 19; returned order did not deduct.
- Backup restored 2 products, 2 orders, 1 expense and 1 campaign.

Final verification:

- Unit/integration: 16 test files, 60 tests, all passed; 0 failed, 0 skipped.
- Playwright: 8 desktop/mobile tests, all passed; 0 failed, 0 skipped.
- Responsive widths: 320, 360, 375, 390, 430, 768 and 1280 px.
- Production build passed with relative `./assets/` paths.
- `npm audit` could not be verified because the registry audit endpoint
  returned HTTP 403 in this environment; no dependency vulnerability result is
  claimed.
- Coverage percentage is not configured and is not claimed.
- No commit, push or public deployment was performed.

## Smart local rating popup

- First visit shows a welcome 5-star popup after a short delay.
- Meaningful successful actions in all 10 modules can trigger a prompt.
- Duplicate action keys are stored; prompts are limited by a 3-day cooldown
  and dismissals by a 7-day cooldown.
- Settings can disable prompts or clear the local rating.
- Rating preferences are stored separately from IndexedDB business records.
- No rating is transmitted, and no public average or user count is claimed.
- Verification: 17 unit/integration files, 65 tests passed; 10 Playwright
  desktop/mobile tests passed, including first-visit submit and no repeat
  after refresh.

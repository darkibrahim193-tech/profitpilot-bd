# Phase 03 Report — Dashboard & Application Navigation

## Implemented

- React Router with hash-based routes for GitHub Pages refresh support.
- Real navigation links for all ten modules with active-page state.
- Scroll restoration to the top after navigation.
- Dashboard data loaded from IndexedDB through Dexie.
- Professional onboarding for new users with no fabricated statistics.
- Date filters: this month, this year, all time and custom range.
- Metrics: revenue, expenses, net profit, total orders, delivered orders,
  returned orders, pending orders, profit margin and average order value.
- Recharts revenue trend, profit trend, expense breakdown and order status.
- Monthly and yearly summaries.
- Low-stock and pending-order attention panel.
- Correct empty states for an empty database and an empty date range.

## Accounting rules used

- Only delivered orders count as realized revenue.
- Pending and cancelled orders do not count as sales.
- Returned orders show their delivery, COD, advertising and other costs as
  return loss.
- General expenses are subtracted once from order profit.

## Preserved for later phases

Orders, inventory, expenses, reports and settings screens still use their
existing behavior until their own approved phases migrate them fully to the
new domain model. The dashboard itself reads only the new IndexedDB records
and never displays the old sample statistics.

## Verification

- Unit and component tests: 7 test files, 16 tests, all passed.
- TypeScript and Vite production build: passed with lazy-loaded route pages.
- Screenshot visual QA remains unverified because the Playwright Chromium
  download failed in Phase 02; it will be retried in Phase 10.

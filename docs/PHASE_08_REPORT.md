# Phase 08 Report — Expense Management & Business Analytics

## Expense management

- Expenses stored in IndexedDB through Dexie.
- Add, edit and delete with confirmation.
- Date, category, amount and note.
- Saved categories plus user-created categories.
- Search, category filter, month filter and sorting.
- Total, current-month, filtered and category totals.
- Monthly expense summary.
- Global expenses remain separate from order-level costs to prevent double
  counting.

## Business analytics

- Analytics use only saved orders, expenses, products and advertising records.
- Optional start and end date range.
- Realized revenue, net profit, margin, expenses, order counts, average order
  value, return rate and return loss.
- Advertising ROAS and cost per delivered ad order.
- Inventory value, potential inventory revenue and low-stock alerts.
- Monthly revenue/profit/expense chart.
- Expense category chart.
- Top products by gross profit and product performance table.
- Order status distribution.
- Empty businesses show an honest empty state instead of sample statistics.

## Verification

- Unit and integration tests: 12 test files, 44 tests, all passed.
- TypeScript and Vite production build: passed.
- Screenshot visual QA remains scheduled for Phase 10.

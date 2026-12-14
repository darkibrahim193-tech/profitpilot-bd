# Phase 09 Report — Reports, Export, Backup & Settings

## Reports and exports

- Monthly, yearly, custom-range and all-time reports.
- Revenue, net profit, margin, expenses and order summary.
- Monthly summary, product performance and expense category tables.
- PDF report generated locally with jsPDF.
- Excel-compatible CSV exports generated with PapaParse for summary, orders,
  inventory, expenses, advertising and monthly records.
- Printable report page with navigation and controls hidden in print layout.

## Backup and restore

- Complete JSON backup of products, orders, order items, inventory movements,
  expenses, advertising records and settings.
- Zod validation before restore.
- Duplicate ID and orphan order-item checks.
- Restore confirmation with record counts.
- Transactional replacement so invalid backups do not replace current data.
- Clear business data with confirmation while preserving settings.

## Settings

- Business name, owner name, logo, currency, currency symbol and date format.
- Courier charges, COD percentage/fixed charge and return charge.
- Editable expense categories.
- Local-data privacy explanation, including no automatic device synchronization.
- DARK IBRAHIM creator credit and Telegram link.

## Verification

- Unit and integration tests: 13 test files, 48 tests, all passed.
- TypeScript and Vite production build: passed.
- Screenshot visual QA remains scheduled for Phase 10.

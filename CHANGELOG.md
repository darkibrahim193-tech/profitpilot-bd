# Changelog

## 4.5.0

- Production release prepared by DARK IBRAHIM with complete accounting,
  inventory, routing, backup, responsive and browser-test verification.

## Unreleased

### Phase 01 — Project foundation

- Inspected and preserved the existing PROFITPILOT-BD application.
- Added the required production and testing dependencies.
- Added domain types, Zod validation schemas and the Dexie IndexedDB schema.
- Added Playwright desktop and mobile test configuration.
- Added the phased development plan and architecture documentation.

### Phase 02 — Premium white SaaS design system

- Replaced the dark interface styling with the specified white fintech palette.
- Added reusable Button, Card, Badge, ConfirmDialog, PageHeader and EmptyState components.
- Added Lucide navigation icons, a collapsible desktop sidebar and mobile navigation.
- Bundled Inter Variable locally for offline typography.

### Phase 03 — Dashboard and navigation

- Added React Router hash routes for all ten modules.
- Rebuilt the dashboard on IndexedDB records with onboarding for new users.
- Added date filters, nine business metrics, Recharts visualizations,
  monthly/yearly summaries and low-stock attention items.
- Removed fabricated dashboard statistics.

### Phase 04 — Profit calculation engine

- Added integer paisa money arithmetic and a dedicated finance engine.
- Rebuilt the profit calculator with Zod validation, fixed/percentage COD,
  break-even price, cost breakdown, reset and copy-summary actions.
- Documented all calculation assumptions and accounting rules.

### Phase 05 — Order management

- Rebuilt orders on IndexedDB with multi-item create/edit, search, filters,
  sorting, details, status management and delete confirmation.
- Added duplicate order ID prevention and historical item price preservation.
- Linked delivered and returned orders to inventory stock movements.

### Phase 06 — Inventory management

- Rebuilt inventory on IndexedDB with product CRUD, category filters, search,
  sorting, low-stock alerts and valuation.
- Added stock in/out actions and automatic movement history.
- Added duplicate product ID and negative stock prevention.

### Phase 07 — Courier and advertising calculators

- Rebuilt courier calculations for delivered/returned parcels, weight, COD
  percentage/fixed fees, return loss and seller receipt.
- Added locally saved courier rates.
- Rebuilt Facebook Ads calculations with ROAS, CPA, delivered-order cost,
  conversion, CTR, CPC, CPM and break-even ROAS.
- Added locally saved advertising campaign records.

### Phase 08 — Expense management and analytics

- Rebuilt expenses on IndexedDB with CRUD, categories, search, month/category
  filters, sorting and monthly totals.
- Rebuilt analytics from real saved orders, expenses, products and advertising
  records with date-range filtering and Recharts visualisations.
- Removed sample analytics from the rebuilt analytics page.

### Phase 09 — Reports, export, backup and settings

- Added monthly, yearly, custom and all-time reports.
- Added local PDF generation and Excel-compatible CSV exports.
- Added validated full JSON backup and transactional restore.
- Rebuilt settings for business profile, logo, currency, courier defaults and
  expense categories.
- Added clear-business-data control with confirmation.

### Phase 10 — Testing, accessibility and visual QA

- Added Playwright desktop/mobile browser tests for all modules, persistence,
  calculators, reports and settings.
- Added skip navigation and improved confirmation dialog keyboard behaviour.
- Fixed desktop sidebar Settings visibility, expense pie rendering and search
  icon overlap found during screenshot QA.

### Phase 11 — Production build and GitHub Pages deployment

- Added GitHub Pages deployment and CI workflows.
- Completed README, user guide, architecture, calculations and deployment docs.
- Verified relative production asset paths and static-host fallback.
- Project is ready for upload; public deployment awaits owner approval.

### Production audit fixes

- Campaign ad spend now affects net profit exactly once through a clear
  accounting switch, preventing both omission and double-counting.
- Added partial delivery and partial return quantity reconciliation for
  revenue, product cost, analytics and inventory stock.
- Updated Telegram branding to @Hunter_1B4H14.
- Added backup app/schema metadata, CSV formula protection, stricter date and
  quantity validation, embedded preview font and responsive browser tests.
- Production release re-audit: in-place campaign editing and month filter,
  dashboard advertising overview/recent activity, Settings version display,
  tablet overflow fix and isolated end-to-end business scenario test.
- Added smart local 5-star rating popup: first-visit prompt, meaningful-action
  triggers across all 10 modules, duplicate prevention, 3-day prompt cooldown,
  7-day dismissal cooldown, Settings toggle and clear-local-rating control.
  Ratings are local feedback only, never public or aggregated statistics.
- Added developer branding with DARK IBRAHIM's supplied logo, Dashboard credit,
  Settings Developer Profile, Developer Spotlight, personal website, Facebook,
  GitHub, personal Telegram @Hunter_1B4H14 and Telegram channel @Darkhunterhex.

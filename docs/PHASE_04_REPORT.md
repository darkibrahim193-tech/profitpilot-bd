# Phase 04 Report — Profit Calculation Engine

## Implemented

- Integer paisa money arithmetic to avoid floating-point rounding errors.
- Dedicated finance engine for revenue, product cost, operating cost, order
  profit, net profit, margin, ROAS, average order value, return rate, return
  loss, cost per delivered order, expenses and inventory valuation.
- Product profit calculator with product name, purchase cost, selling price,
  packaging, advertising, delivery, fixed or percentage COD charge, other
  costs and quantity.
- Outputs: gross revenue, total cost, net profit, profit per unit, profit
  margin, markup and break-even selling price.
- Zod validation with inline error messages.
- Saved inventory products can fill the calculator when products exist.
- Reset and copy-summary actions.
- Calculation assumptions documented in `docs/CALCULATIONS.md`.

## Verification

- Unit and component tests: 8 test files, 22 tests, all passed.
- TypeScript and Vite production build: passed.
- Screenshot visual QA remains scheduled for Phase 10.

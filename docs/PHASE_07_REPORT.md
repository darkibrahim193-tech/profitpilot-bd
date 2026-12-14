# Phase 07 Report — Courier & Advertising Calculators

## Courier calculator

- Inside Dhaka and outside Dhaka manual rates.
- Parcel weight with additional-kilogram charges.
- Delivered and returned parcel quantities.
- COD percentage and fixed charge.
- Return charge, with an explicit option for whether delivery is also charged
  on returned parcels.
- Total courier cost, collected COD, seller receipt, cost per delivered parcel,
  return rate and return loss.
- Courier rates can be saved locally and reused.

## Facebook Ads calculator

- Manual campaign name, date, spend, attributed revenue, orders, delivered
  orders, clicks, impressions and profit before ads.
- ROAS, break-even ROAS, cost per order, cost per delivered order, conversion
  rate, delivered conversion, CTR, CPC, CPM, average attributed order value,
  delivered rate and net result after ads.
- Campaign records can be saved, loaded and deleted locally.
- Attributed revenue is clearly identified as user-entered attribution, not a
  Facebook API result.
- Delivered orders cannot exceed total orders.

## Verification

- Unit and integration tests: 11 test files, 39 tests, all passed.
- TypeScript and Vite production build: passed.
- Screenshot visual QA remains scheduled for Phase 10.

# ProfitPilot BD

**Know Your Profit. Control Your Business.**

Version **4.5.0**

ProfitPilot BD is a free, static business-profit web app for Bangladeshi online
sellers and small businesses. It runs entirely in the browser: no backend, no
paid API, no account and no external database.

Created by **DARK IBRAHIM**  
Cyber Security Expert & Bug Hunter • Cyber Security Tools Developer  
Telegram: [@Hunter_1B4H14](https://t.me/Hunter_1B4H14)  
GitHub: [darkibrahim193-tech](https://github.com/darkibrahim193-tech)  
Website: [darkibrahim193-tech.github.io](https://darkibrahim193-tech.github.io/)  
Facebook: [DARK IBRAHIM](https://www.facebook.com/profile.php?id=61597188071401)  
Live app: [ProfitPilot BD](https://darkibrahim193-tech.github.io/profitpilot-bd/)


## Modules

1. **Business Dashboard** — revenue, expenses, net profit, margin, orders,
   returns, charts and attention alerts.
2. **Profit Calculator** — product profit, margin, markup and break-even price.
3. **Order Management** — multi-item orders, seven statuses, search, filters,
   sorting, details and historical prices.
4. **Inventory Management** — products, stock in/out, movement history,
   low-stock alerts and valuation.
5. **Courier & Return Calculator** — Dhaka zones, weight, COD percentage/fixed
   fee, delivered/returned parcels and return loss.
6. **Facebook Ads Calculator** — ROAS, CPA, delivered-order cost, conversion,
   CTR, CPC, CPM and break-even ROAS.
7. **Expense Manager** — categories, search, month filters and monthly totals.
8. **Business Analytics** — real-data charts, product performance and alerts.
9. **Reports & Exports** — monthly/yearly/custom reports, PDF and CSV exports.
10. **Settings & Data Management** — business profile, courier defaults,
    validated JSON backup/restore and privacy controls.

## Accounting rules

- Delivered orders count as realized revenue.
- Pending and cancelled orders do not count as sales.
- Returned orders are tracked separately and their costs count as return loss.
- Order-level costs and global expenses are separate, preventing double
  counting.
- Historical order prices and costs do not change when product prices change.

## Privacy

Business records are stored in the current browser's IndexedDB database. They
are not sent to a server and do not automatically synchronize between devices.
Download a JSON backup regularly, especially before clearing browser data or
changing devices.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

## Test

```bash
npm run test:unit
```

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

## Production build

```bash
npm run build
```

The static production files are created in `dist/`.

## GitHub Pages

The repository includes `.github/workflows/deploy.yml`. GitHub Pages is the
selected host for this free, non-commercial, local-first edition. Deployment
is manual-only: pushing code never publishes the site without DARK IBRAHIM's
explicit authorization.

See [DEPLOYMENT.md](DEPLOYMENT.md) for exact steps.

## Documentation

- [USER_GUIDE.md](USER_GUIDE.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [CALCULATIONS.md](CALCULATIONS.md)
- [DEPLOYMENT.md](DEPLOYMENT.md)
- [CHANGELOG.md](CHANGELOG.md)
- [LICENSE](LICENSE)

## Important

Courier rates differ by company and seller contract. Enter your own rates in
**Settings** or the Courier Calculator before using a result for a real order.

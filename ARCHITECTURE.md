# Architecture

PROFITPILOT BD is a 100% static, client-side React application. It needs no
backend, paid API, authentication service or external database.

## Layers

- `src/domain/` — business types, default settings and Zod validation schemas.
- `src/db/` — Dexie database definition and IndexedDB schema versions.
- `src/calculations/` — independently tested financial formulas.
- `src/features/` — feature-specific business logic.
- `src/pages/` — route-level screens for the ten application modules.
- `src/components/` — reusable layout, card, chart, form, table and feedback UI.
- `src/services/` — order, inventory, expense, settings, backup, report and
  export services.
- `src/hooks/` — page data loading and actions over the local database.

## Local database

Dexie manages these IndexedDB tables:

- products
- orders
- orderItems
- inventoryMovements
- expenses
- advertisingRecords
- settings

Schema changes must be added as a new Dexie version with an upgrade path.
Existing version definitions must not be rewritten after release.

Business data stays in the user's browser on the current device. It is not
sent to an external service and is not automatically synchronized between
devices. JSON backup and restore provide manual data transfer.

## Deployment shape

Vite uses relative asset paths so the production build can run from a GitHub
Pages repository sub-path. Hash-based routing supports direct route refresh on static hosting, and the
deployment workflow also creates a `404.html` fallback.

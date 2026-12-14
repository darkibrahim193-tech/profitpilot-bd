# Design System

ProfitPilot BD uses a premium white fintech SaaS interface.

## Tokens

- Background: `#F8FAFC`
- Surface: `#FFFFFF`
- Primary text: `#172033`
- Secondary text: `#64748B`
- Primary accent: `#2563EB`
- Success: `#16A34A`
- Warning: `#D97706`
- Danger: `#DC2626`
- Border: `#E2E8F0`
- Typography: Inter Variable, bundled locally for offline use

## Components

- `Button` — primary, secondary, ghost and danger actions
- `Card` and `CardHeader` — structured white surfaces
- `Badge` — status and category labels
- `ConfirmDialog` — accessible destructive-action confirmation
- `PageHeader` — consistent page hierarchy
- `StatCard` — financial metric presentation
- `EmptyState` — custom no-data guidance
- Layout — collapsible desktop sidebar and touch-friendly mobile navigation

## Interaction rules

- Every visible control must perform a real action.
- Focus states remain visible for keyboard users.
- Touch targets are at least 44px where practical.
- Motion is restrained and respects `prefers-reduced-motion`.
- Tables scroll inside their container instead of causing page overflow.

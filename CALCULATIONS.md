# Calculation Rules

ProfitPilot BD calculates money in integer minor units. For BDT, values are
converted to paisa before addition, subtraction and multiplication, then
converted back for display. This avoids floating-point errors such as
`0.1 + 0.2 !== 0.3` in JavaScript.

## Product profit calculator

```text
Gross revenue = selling price × quantity
Product cost = purchase cost × quantity
COD charge = fixed amount, or gross revenue × COD percentage
Total cost = product cost + packaging + advertising + delivery + COD + other
Net profit = gross revenue - total cost
Profit per unit = net profit ÷ quantity
Profit margin = net profit ÷ gross revenue × 100
```

Break-even selling price is the per-unit price where net profit becomes zero.
When COD is a percentage, the break-even price includes that percentage.

Packaging, advertising, delivery, COD and other costs in the calculator are
entered for the whole order being calculated, not per unit.

## Orders

```text
Realized revenue = sum of delivered item selling prices × delivered quantities
Product cost = sum of delivered item purchase costs × delivered quantities
Order operating cost = delivery + COD fee + advertising allocation + other cost
Order net profit = realized revenue - product cost - order operating cost
```

Accounting rules:

- Only delivered orders count as realized sales.
- Pending, confirmed, processing and shipped orders do not count as revenue.
- Cancelled orders do not count as sales or operating cost in the dashboard.
- Returned orders count delivery, COD, advertising and other costs as loss.
- Partially delivered quantities use the delivered quantity when supplied.
- Historical order item prices and costs are stored on the order, so changing
  a product price later does not rewrite past financial records.

## Business totals

```text
Net profit = sum of order net profit - general expenses
Profit margin = net profit ÷ realized revenue × 100
Average order value = realized revenue ÷ delivered orders
Return rate = returned orders ÷ eligible shipped orders × 100
```

Eligible shipped orders are shipped, delivered and returned orders.

General expenses are subtracted once. If a cost is already recorded on an
order, do not record the same cost again as a general expense.

## Advertising

```text
ROAS = attributed revenue ÷ advertising spend
Cost per order = advertising spend ÷ total orders
Cost per delivered order = advertising spend ÷ delivered orders
Conversion rate = orders ÷ clicks × 100
Click-through rate = clicks ÷ impressions × 100
```

Attributed revenue is revenue assigned to an advertising campaign. It is not
automatically the same as total business revenue.

## Courier and returns

```text
Total delivery cost = delivered parcels × delivery charge
Total return cost = returned parcels × return charge
COD charges = COD amount × COD percentage + fixed COD charge
Return loss = return cost + unrecovered delivery and related order costs
```

Courier rates are configured manually by the seller. ProfitPilot BD does not
claim live courier prices or tracking.

## Inventory

```text
Inventory valuation = sum of purchase price × current stock
Potential inventory revenue = sum of selling price × current stock
```

## Safe handling

- Zero denominators return zero instead of infinity or NaN.
- Invalid and negative calculator inputs are rejected by validation.
- Empty datasets produce zero totals and empty states, not invented values.
- Currency formatting changes only the symbol and number format; it does not
  convert exchange rates.

## Courier scenario

- Delivery per parcel = zone charge + additional whole kilograms × extra-kg charge.
- COD fee per delivered parcel = COD amount × COD percentage + fixed COD charge.
- Return cost per parcel = return charge, plus delivery charge when the user
  selects that courier policy.
- Total courier cost = delivered delivery cost + COD fees + return cost.
- Seller receives = collected COD from delivered parcels − total courier cost.
- Returned parcels never add COD revenue.

## Advertising

- ROAS = attributed revenue ÷ ad spend.
- Cost per order = ad spend ÷ orders.
- Cost per delivered order = ad spend ÷ delivered orders.
- Conversion rate = orders ÷ clicks × 100.
- CTR = clicks ÷ impressions × 100.
- Break-even ROAS = attributed revenue ÷ profit before ads.
- Net after ads = profit before ads − ad spend.
- Attributed revenue is entered by the user; ProfitPilot BD does not claim it
  came from a Facebook API.

## Campaign advertising source of truth

Each saved campaign has an **Include campaign spend in net profit** switch.

- Switch on, or an older record without the switch: campaign `adSpend` is
  deducted exactly once from Dashboard, Analytics, monthly and report net
  profit for the campaign date.
- Switch off: the spend is excluded from net profit because the user confirms
  it is already recorded in order advertising costs or global Expenses.
- ROAS and cost per delivered order always use total campaign spend, whether
  or not the accounting switch is on.
- Do not record the same spend in Ads, an order cost and Expenses. Choose one
  source, or turn the Ads switch off when another source already contains it.

## Partial delivery and partial return

For a delivered order, realized quantity per item is:

```text
net delivered quantity = delivered quantity - returned quantity
```

Revenue, product cost, product performance and stock deduction use this net
quantity. A fully returned order restores its net delivered stock. Pending,
confirmed, processing, shipped and cancelled orders do not deduct stock.

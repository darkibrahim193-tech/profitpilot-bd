import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCopy, RotateCcw, TriangleAlert } from 'lucide-react';
import { db } from '../db/database';
import type { Product } from '../domain/types';
import { productProfitSchema } from '../domain/schemas';
import {
  calculateProductProfit,
  type ProductProfitInput,
} from '../calculations/profit';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field, NumberInput } from '../components/forms/Field';
import { percent } from '../utils/format';

const initialInput: ProductProfitInput = {
  productName: '',
  purchaseCost: 650,
  sellingPrice: 1290,
  packagingCost: 20,
  advertisingCost: 120,
  deliveryCost: 120,
  codCharge: 1,
  codChargeType: 'percent',
  otherCost: 0,
  quantity: 1,
};

export function ProfitCalculator() {
  const [input, setInput] = useState<ProductProfitInput>(initialInput);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    let active = true;
    db.products
      .toArray()
      .then((records) => {
        if (active) setProducts(records.sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const validation = useMemo(() => productProfitSchema.safeParse(input), [input]);
  const errors = useMemo(() => {
    if (validation.success) return {} as Record<string, string>;
    return Object.fromEntries(
      validation.error.issues.map((issue) => [String(issue.path[0] ?? 'form'), issue.message]),
    ) as Record<string, string>;
  }, [validation]);
  const result = useMemo(() => calculateProductProfit(input), [input]);

  const setNumber = (key: keyof ProductProfitInput) => (value: number) =>
    setInput((current) => ({ ...current, [key]: value }));

  const chooseProduct = (id: string) => {
    setSelectedProductId(id);
    const product = products.find((item) => item.id === id);
    if (!product) return;
    setInput((current) => ({
      ...current,
      productName: product.name,
      purchaseCost: product.purchasePrice,
      sellingPrice: product.sellingPrice,
    }));
  };

  const copySummary = async () => {
    const summary = [
      `ProfitPilot BD — ${input.productName || 'Product profit calculation'}`,
      `Quantity: ${input.quantity}`,
      `Gross revenue: ${formatMoney(result.grossRevenue)}`,
      `Total cost: ${formatMoney(result.totalCost)}`,
      `Net profit: ${formatMoney(result.netProfit)}`,
      `Profit per unit: ${formatMoney(result.profitPerUnit)}`,
      `Profit margin: ${percent(result.profitMargin)}`,
      `Break-even selling price: ${formatMoney(result.breakEvenSellingPrice)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopyMessage('Calculation summary copied.');
      notifyMeaningfulAction('Profit Calculator', 'copied-profit-summary');
    } catch {
      setCopyMessage('Copy was blocked by this browser. You can still read the result on screen.');
    }
  };

  const numberFields: Array<[keyof ProductProfitInput, string]> = [
    ['purchaseCost', 'Purchase cost per unit (৳)'],
    ['sellingPrice', 'Selling price per unit (৳)'],
    ['quantity', 'Quantity'],
    ['packagingCost', 'Packaging cost for this order (৳)'],
    ['advertisingCost', 'Advertising cost for this order (৳)'],
    ['deliveryCost', 'Delivery cost for this order (৳)'],
    ['otherCost', 'Other costs (৳)'],
  ];

  return (
    <div className="page">
      <div className="two-column align-start">
        <Card>
          <CardHeader
            title="Product and order costs"
            description="Enter your real costs. Results update instantly and nothing is uploaded."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setInput(initialInput);
                  setSelectedProductId('');
                  setCopyMessage('');
                }}
              >
                <RotateCcw size={16} aria-hidden="true" /> Reset
              </Button>
            }
          />

          {products.length ? (
            <div className="mb-5">
              <Field label="Use a saved inventory product">
                <select value={selectedProductId} onChange={(event) => chooseProduct(event.target.value)}>
                  <option value="">Enter values manually</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — cost {formatMoney(product.purchasePrice)}, price {formatMoney(product.sellingPrice)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : null}

          <div className="form-grid">
            <Field label="Product name">
              <input
                value={input.productName}
                onChange={(event) => setInput({ ...input, productName: event.target.value })}
                placeholder="Example: Wireless Earbuds"
                aria-invalid={Boolean(errors.productName)}
              />
            </Field>
            {numberFields.map(([key, label]) => (
              <Field key={key} label={label}>
                <NumberInput value={Number(input[key])} onChange={setNumber(key)} />
                {errors[key] ? <small className="font-semibold text-red-600">{errors[key]}</small> : null}
              </Field>
            ))}
            <Field label="COD charge type">
              <select
                value={input.codChargeType}
                onChange={(event) =>
                  setInput({ ...input, codChargeType: event.target.value as ProductProfitInput['codChargeType'] })
                }
              >
                <option value="percent">Percentage of revenue</option>
                <option value="fixed">Fixed amount</option>
              </select>
            </Field>
            <Field label={input.codChargeType === 'percent' ? 'COD charge (%)' : 'COD charge (৳)'}>
              <NumberInput value={input.codCharge} onChange={setNumber('codCharge')} />
              {errors.codCharge ? <small className="font-semibold text-red-600">{errors.codCharge}</small> : null}
            </Field>
          </div>

          {!validation.success ? (
            <p className="notice border-red-200 bg-red-50 text-red-700" role="alert">
              Please correct the highlighted values before using this result.
            </p>
          ) : null}
        </Card>

        <section className="page compact" aria-live="polite">
          <div
            className={`rounded-2xl border p-6 shadow-sm ${
              result.netProfit >= 0
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Net profit</p>
                <strong className={`mt-2 block text-4xl font-extrabold tracking-tight ${result.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {formatMoney(result.netProfit)}
                </strong>
                <p className="mt-2 text-sm text-slate-600">
                  {formatMoney(result.profitPerUnit)} profit per unit • {percent(result.profitMargin)} margin
                </p>
              </div>
              <Badge tone={result.netProfit > 0 ? 'green' : result.netProfit < 0 ? 'red' : 'amber'}>
                {result.netProfit > 0 ? (
                  <><CheckCircle2 size={14} aria-hidden="true" /> Profitable</>
                ) : result.netProfit < 0 ? (
                  <><TriangleAlert size={14} aria-hidden="true" /> Loss</>
                ) : (
                  'Break-even'
                )}
              </Badge>
            </div>
          </div>

          <section className="grid gap-4 sm:grid-cols-2">
            {[
              ['Gross revenue', formatMoney(result.grossRevenue), `${input.quantity} unit(s)`],
              ['Total cost', formatMoney(result.totalCost), 'Product and operating costs'],
              ['Profit per unit', formatMoney(result.profitPerUnit), `${percent(result.markupPercent)} markup on purchase cost`],
              ['Break-even price', formatMoney(result.breakEvenSellingPrice), 'Minimum price per unit'],
            ].map(([label, value, hint]) => (
              <article key={label} className="stat-card tone-blue">
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{hint}</small>
              </article>
            ))}
          </section>

          <Card>
            <CardHeader title="Cost breakdown" description="Every cost included in the result." />
            <dl className="breakdown">
              <div><dt>Gross revenue</dt><dd>{formatMoney(result.grossRevenue)}</dd></div>
              <div><dt>Purchase cost</dt><dd>- {formatMoney(result.productCostTotal)}</dd></div>
              <div><dt>Packaging</dt><dd>- {formatMoney(input.packagingCost)}</dd></div>
              <div><dt>Advertising</dt><dd>- {formatMoney(input.advertisingCost)}</dd></div>
              <div><dt>Delivery</dt><dd>- {formatMoney(input.deliveryCost)}</dd></div>
              <div><dt>COD charge</dt><dd>- {formatMoney(result.codChargeAmount)}</dd></div>
              <div><dt>Other costs</dt><dd>- {formatMoney(input.otherCost)}</dd></div>
              <div className="total"><dt>Net profit</dt><dd>{formatMoney(result.netProfit)}</dd></div>
            </dl>
            <div className="button-row">
              <Button onClick={() => void copySummary()} disabled={!validation.success}>
                <ClipboardCopy size={17} aria-hidden="true" /> Copy summary
              </Button>
            </div>
            {copyMessage ? <p className="notice mt-4">{copyMessage}</p> : null}
          </Card>
        </section>
      </div>
    </div>
  );
}

import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '../db/database';
import type { AdvertisingRecord, Expense, Order, Product } from '../domain/types';
import { buildAnalytics } from '../features/analytics/analyticsLogic';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field } from '../components/forms/Field';

const colors = ['#2563EB', '#16A34A', '#D97706', '#DC2626', '#7C3AED', '#0891B2', '#DB2777', '#64748B'];

export function Analytics() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [advertising, setAdvertising] = useState<AdvertisingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [orderRecords, expenseRecords, productRecords, adRecords] = await Promise.all([
        db.orders.toArray(),
        db.expenses.toArray(),
        db.products.toArray(),
        db.advertisingRecords.toArray(),
      ]);
      setOrders(orderRecords);
      setExpenses(expenseRecords);
      setProducts(productRecords);
      setAdvertising(adRecords);
      setError('');
    } catch {
      setError('Analytics data could not be loaded from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const analytics = useMemo(
    () => buildAnalytics(orders, expenses, products, advertising, { start, end }),
    [orders, expenses, products, advertising, start, end],
  );
  useEffect(() => {
    if (orders.length || expenses.length || products.length || advertising.length) {
      const timer = window.setTimeout(
        () => notifyMeaningfulAction('Analytics', `reviewed-${new Date().toISOString().slice(0, 10)}`),
        4000,
      );
      return () => window.clearTimeout(timer);
    }
  }, [orders.length, expenses.length, products.length, advertising.length]);
  const hasData = orders.length || expenses.length || products.length || advertising.length;

  if (loading) return <div className="panel"><p className="muted">Loading analytics…</p></div>;
  if (error) return <EmptyState title="Analytics could not load" text={error} action={<Button onClick={() => void reload()}>Try again</Button>} />;
  if (!hasData) {
    return (
      <EmptyState
        title="No business data yet"
        text="Add products, orders, expenses or advertising records. Analytics will be calculated only from your real saved data."
      />
    );
  }

  const stats: Array<[string, string, string]> = [
    ['Realized revenue', formatMoney(analytics.revenue), 'Delivered orders only'],
    ['Net profit', formatMoney(analytics.profit), 'After order and global expenses'],
    ['Profit margin', `${analytics.margin.toFixed(1)}%`, 'Net profit divided by revenue'],
    ['Global expenses', formatMoney(analytics.expenseTotal), 'Selected period'],
    ['Campaign ads in net profit', formatMoney(analytics.includedAdSpend), analytics.excludedAdSpend ? `${formatMoney(analytics.excludedAdSpend)} excluded as already recorded elsewhere` : 'Deducted exactly once'],
    ['Total orders', String(analytics.totalOrders), `${analytics.deliveredOrders} delivered`],
    ['Average order value', formatMoney(analytics.averageOrderValue), 'Revenue per delivered order'],
    ['Return rate', `${analytics.returnRate.toFixed(1)}%`, `${analytics.returnedOrders} returned orders`],
    ['Return loss', formatMoney(analytics.returnLoss), 'Returned order costs'],
    ['Advertising ROAS', analytics.roas.toFixed(2), `${formatMoney(analytics.adSpend)} ad spend`],
    ['Cost per delivered ad order', formatMoney(analytics.costPerDeliveredAdOrder), 'From saved campaigns'],
    ['Inventory value', formatMoney(analytics.inventoryValue), 'At purchase price'],
    ['Potential inventory revenue', formatMoney(analytics.potentialInventoryRevenue), 'At selling price'],
  ];

  return (
    <div className="page">
      <Card>
        <CardHeader
          title="Analysis period"
          description="Leave dates empty to analyse all saved records."
          action={(start || end) ? <Button variant="secondary" onClick={() => { setStart(''); setEnd(''); }}>Clear dates</Button> : undefined}
        />
        <div className="form-grid">
          <Field label="Start date"><input type="date" value={start} max={end || undefined} onChange={(event) => setStart(event.target.value)} /></Field>
          <Field label="End date"><input type="date" value={end} min={start || undefined} onChange={(event) => setEnd(event.target.value)} /></Field>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, hint]) => (
          <article key={label} className="stat-card tone-blue">
            <span>{label}</span><strong>{value}</strong><small>{hint}</small>
          </article>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Monthly revenue and profit" description="Calculated from delivered, returned and expense records." />
          {analytics.monthly.length ? (
            <div className="h-80" aria-label="Monthly revenue and profit chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatMoney(Number(value))} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563EB" strokeWidth={3} />
                  <Line type="monotone" dataKey="profit" name="Net profit" stroke="#16A34A" strokeWidth={3} />
                  <Line type="monotone" dataKey="expenses" name="Global expenses" stroke="#D97706" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No monthly data" text="No orders or expenses fall inside this period." />}
        </Card>

        <Card>
          <CardHeader title="Expense breakdown" description="Global expenses by category." />
          {analytics.expenseBreakdown.length ? (
            <div className="h-80" aria-label="Expense breakdown chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.expenseBreakdown} isAnimationActive={false} dataKey="value" nameKey="name" outerRadius={105} label>
                    {analytics.expenseBreakdown.map((entry, index) => (
                      <Cell key={entry.name} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(Number(value))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No expenses in this period" text="Add expenses to see the category breakdown." />}
        </Card>

        <Card>
          <CardHeader title="Top products by gross profit" description="Delivered order items only, before order operating costs." />
          {analytics.topProducts.length ? (
            <div className="h-80" aria-label="Top products chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={120} />
                  <Tooltip formatter={(value) => formatMoney(Number(value))} />
                  <Bar dataKey="grossProfit" name="Gross profit" fill="#2563EB" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No delivered product sales" text="Delivered orders will appear here automatically." />}
        </Card>

        <Card>
          <CardHeader title="Order status distribution" description="All orders inside the selected period." />
          {analytics.statusBreakdown.length ? (
            <div className="h-80" aria-label="Order status chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.statusBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" name="Orders" fill="#16A34A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No orders in this period" text="Change the date range or add an order." />}
        </Card>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Product performance" description="Quantity, revenue and gross profit from delivered orders." />
          {analytics.topProducts.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Product</th><th>Qty</th><th>Revenue</th><th>Gross profit</th></tr></thead>
                <tbody>
                  {analytics.topProducts.map((product) => (
                    <tr key={product.name}>
                      <td><strong>{product.name}</strong></td>
                      <td>{product.quantity}</td>
                      <td>{formatMoney(product.revenue)}</td>
                      <td className={product.grossProfit >= 0 ? 'positive' : 'negative'}>{formatMoney(product.grossProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No product performance yet" text="Delivered orders are needed for this table." />}
        </Card>

        <Card>
          <CardHeader title="Business attention" description="Calculated alerts from current records." />
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
              <span>Orders still in progress</span><Badge tone="amber">{analytics.pendingOrders}</Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
              <span>Returned orders</span><Badge tone="red">{analytics.returnedOrders}</Badge>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>Low-stock products</span><Badge tone="amber">{analytics.lowStockProducts.length}</Badge>
              </div>
              {analytics.lowStockProducts.length ? (
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {analytics.lowStockProducts.map((product) => `${product.name} (${product.currentStock})`).join(', ')}
                </p>
              ) : <p className="mt-2 text-sm text-slate-500">No product is at or below its minimum stock.</p>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
              <span>Attributed advertising revenue</span><strong>{formatMoney(analytics.attributedRevenue)}</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

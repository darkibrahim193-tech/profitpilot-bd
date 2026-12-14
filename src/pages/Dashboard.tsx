import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { DeveloperCredit } from '../components/branding/DeveloperBranding';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Boxes,
  CircleDollarSign,
  ClipboardList,
  PackagePlus,
  ReceiptText,
  Settings2,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useDashboardData } from '../hooks/useDashboardData';
import {
  dashboardSummary,
  expenseBreakdown,
  inRange,
  orderStatusData,
  periodSummaries,
  rangeFor,
  trendData,
  type DashboardRange,
} from '../features/finance/dashboardLogic';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field } from '../components/forms/Field';
import { money, percent, today } from '../utils/format';

const chartColors = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#64748b'];

export function Dashboard() {
  const { data, loading, error, reload } = useDashboardData();
  const [range, setRange] = useState<DashboardRange>('month');
  const [custom, setCustom] = useState({ from: today().slice(0, 8) + '01', to: today() });
  const [summaryPeriod, setSummaryPeriod] = useState<'month' | 'year'>('month');

  const selectedRange = useMemo(() => rangeFor(range, custom), [range, custom]);
  const orders = useMemo(
    () => data.orders.filter((order) => inRange(order.date, selectedRange)),
    [data.orders, selectedRange],
  );
  const expenses = useMemo(
    () => data.expenses.filter((expense) => inRange(expense.date, selectedRange)),
    [data.expenses, selectedRange],
  );
  const advertising = useMemo(
    () => data.advertising.filter((record) => inRange(record.date, selectedRange)),
    [data.advertising, selectedRange],
  );
  const summary = useMemo(
    () => dashboardSummary(orders, expenses, advertising),
    [orders, expenses, advertising],
  );
  const trends = useMemo(
    () => trendData(orders, expenses, range === 'year' ? 'month' : 'day', advertising),
    [orders, expenses, advertising, range],
  );
  const expenseData = useMemo(() => expenseBreakdown(expenses), [expenses]);
  const statusData = useMemo(() => orderStatusData(orders), [orders]);
  const periods = useMemo(
    () => periodSummaries(data.orders, data.expenses, summaryPeriod, data.advertising),
    [data.orders, data.expenses, data.advertising, summaryPeriod],
  );
  useEffect(() => {
    if (!loading && !error && data.orders.length + data.expenses.length + data.advertising.length > 0) {
      const timer = window.setTimeout(
        () => notifyMeaningfulAction('Dashboard', `reviewed-${today()}`),
        4000,
      );
      return () => window.clearTimeout(timer);
    }
  }, [loading, error, data.orders.length, data.expenses.length, data.advertising.length]);
  const lowStock = data.products.filter((product) => product.currentStock <= product.minimumStock);
  const hasAnyData = data.products.length + data.orders.length + data.expenses.length + data.advertising.length > 0;

  if (loading) {
    return (
      <div className="page" aria-busy="true">
        <Card>
          <p className="muted">Loading your business dashboard…</p>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <EmptyState
          title="Dashboard could not load"
          text={error}
          action={<Button onClick={() => void reload()}>Try again</Button>}
        />
      </div>
    );
  }

  if (!hasAnyData) {
    return (
      <div className="page">
        <section className="overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-6 shadow-sm sm:p-9">
          <p className="eyebrow">Welcome to ProfitPilot BD</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Know Your Profit. Control Your Business.
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-slate-600">
            Your dashboard starts empty because it uses only your real business records.
            Add your first product and order, and ProfitPilot BD will calculate revenue,
            expenses, returns and net profit automatically.
          </p>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Settings2,
                title: '1. Set up your business',
                text: 'Add your business name and courier rates.',
                to: '/settings',
                label: 'Open settings',
              },
              {
                icon: PackagePlus,
                title: '2. Add your products',
                text: 'Record purchase price, selling price and stock.',
                to: '/inventory',
                label: 'Add products',
              },
              {
                icon: ShoppingBag,
                title: '3. Record orders',
                text: 'Track delivered, pending and returned orders.',
                to: '/orders',
                label: 'Add orders',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <article key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon size={21} aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-bold text-slate-950">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{step.text}</p>
                  <Link className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-700 no-underline hover:underline" to={step.to}>
                    {step.label} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <CircleDollarSign size={17} className="text-emerald-600" aria-hidden="true" />
            No sample statistics are shown. Every number will come from records you enter.
          </p>
        </section>
        <DeveloperCredit />
      </div>
    );
  }

  const metrics = [
    { label: 'Total revenue', value: money(summary.revenue), hint: 'Delivered sales only', tone: 'blue' },
    { label: 'Total expenses', value: money(summary.expenses), hint: `${expenses.length} expense records + ${money(summary.advertisingSpend)} campaign ads in net profit`, tone: 'amber' },
    { label: 'Net profit', value: money(summary.netProfit), hint: `${percent(summary.profitMargin)} profit margin`, tone: summary.netProfit >= 0 ? 'green' : 'red' },
    { label: 'Total orders', value: String(summary.totalOrders), hint: 'In selected period', tone: 'blue' },
    { label: 'Delivered orders', value: String(summary.deliveredOrders), hint: 'Realized sales', tone: 'green' },
    { label: 'Returned orders', value: String(summary.returnedOrders), hint: `${money(summary.returnLoss)} return loss`, tone: 'red' },
    { label: 'Pending orders', value: String(summary.pendingOrders), hint: 'Including shipped orders', tone: 'amber' },
    { label: 'Profit margin', value: percent(summary.profitMargin), hint: 'Net profit divided by revenue', tone: 'blue' },
    { label: 'Average order value', value: money(summary.averageOrderValue), hint: 'Per delivered order', tone: 'green' },
  ] as const;

  return (
    <div className="page">
      <section className="hero-panel">
        <div>
          <span className="eyebrow">Business overview</span>
          <h2>{data.settings.businessName}</h2>
          <p>Real results from your stored products, orders and expenses.</p>
        </div>
        <div className="hero-profit">
          <span>Net profit</span>
          <strong className={summary.netProfit >= 0 ? 'positive' : 'negative'}>{money(summary.netProfit)}</strong>
          <small>{percent(summary.profitMargin)} margin in selected period</small>
        </div>
      </section>

      <DeveloperCredit />

      <Card>
        <CardHeader title="Date filter" description="Choose the period used by every metric and chart below." />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Dashboard date range">
          {([
            ['month', 'This month'],
            ['year', 'This year'],
            ['all', 'All time'],
            ['custom', 'Custom range'],
          ] as Array<[DashboardRange, string]>).map(([value, label]) => (
            <Button
              key={value}
              variant={range === value ? 'primary' : 'secondary'}
              onClick={() => setRange(value)}
              aria-pressed={range === value}
            >
              {label}
            </Button>
          ))}
        </div>
        {range === 'custom' ? (
          <div className="form-grid mt-5">
            <Field label="From date">
              <input type="date" value={custom.from} max={custom.to} onChange={(event) => setCustom({ ...custom, from: event.target.value })} />
            </Field>
            <Field label="To date">
              <input type="date" value={custom.to} min={custom.from} onChange={(event) => setCustom({ ...custom, to: event.target.value })} />
            </Field>
          </div>
        ) : null}
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Business metrics">
        {metrics.map((metric) => (
          <article key={metric.label} className={`stat-card tone-${metric.tone}`}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.hint}</small>
          </article>
        ))}
      </section>

      {orders.length || expenses.length || advertising.length ? (
        <>
          <div className="two-column">
            <Card>
              <CardHeader title="Revenue trend" description="Delivered revenue in the selected period." />
              <div className="h-72" aria-label="Revenue trend chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={(value: number) => `৳${value}`} tick={{ fontSize: 12 }} width={72} />
                    <Tooltip formatter={(value) => money(Number(value))} />
                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#2563eb" fill="#bfdbfe" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <CardHeader title="Profit trend" description="Order profit after global expenses and included campaign ad spend." />
              <div className="h-72" aria-label="Profit trend chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={(value: number) => `৳${value}`} tick={{ fontSize: 12 }} width={72} />
                    <Tooltip formatter={(value) => money(Number(value))} />
                    <Bar dataKey="profit" name="Net profit" radius={[6, 6, 0, 0]}>
                      {trends.map((row, index) => (
                        <Cell key={`${row.label}-${index}`} fill={row.profit >= 0 ? '#16a34a' : '#dc2626'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <CardHeader title="Expense breakdown" description="General expenses by category." />
              {expenseData.length ? (
                <div className="h-72" aria-label="Expense breakdown chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expenseData} isAnimationActive={false} dataKey="value" nameKey="name" innerRadius={58} outerRadius={96} paddingAngle={2}>
                        {expenseData.map((item, index) => (
                          <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => money(Number(value))} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No expenses in this period" text="Add an expense to see its category breakdown here." />
              )}
            </Card>
            <Card>
              <CardHeader title="Order status" description="Orders grouped by their current status." />
              {statusData.length ? (
                <div className="h-72" aria-label="Order status chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusData} layout="vertical" margin={{ left: 18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={86} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="Orders" fill="#2563eb" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No orders in this period" text="Orders you record will appear here by status." />
              )}
            </Card>
          </div>
        </>
      ) : (
        <EmptyState
          title="No records in this period"
          text="Choose another date range, or add orders and expenses for this period."
          action={<Button variant="secondary" onClick={() => setRange('all')}>Show all time</Button>}
        />
      )}

      <div className="two-column align-start">
        <Card>
          <CardHeader title="Advertising overview" description="Campaign records in the selected period." />
          {advertising.length ? (
            <ul className="grid gap-3 text-sm text-slate-600">
              <li><strong className="text-slate-950">{advertising.length}</strong> saved campaigns</li>
              <li>Total campaign spend: <strong className="text-slate-950">{money(advertising.reduce((sum, record) => sum + record.adSpend, 0))}</strong></li>
              <li>Included in net profit: <strong className="text-slate-950">{money(summary.advertisingSpend)}</strong></li>
              <li>Attributed revenue: <strong className="text-slate-950">{money(advertising.reduce((sum, record) => sum + record.attributedRevenue, 0))}</strong></li>
              <li>ROAS: <strong className="text-slate-950">{(advertising.reduce((sum, record) => sum + record.adSpend, 0) > 0 ? advertising.reduce((sum, record) => sum + record.attributedRevenue, 0) / advertising.reduce((sum, record) => sum + record.adSpend, 0) : 0).toFixed(2)}</strong></li>
            </ul>
          ) : (
            <EmptyState title="No campaigns in this period" text="Saved Facebook campaign records will appear here." />
          )}
        </Card>

        <Card>
          <CardHeader title="Recent activity" description="Latest orders, expenses and campaigns from your records." />
          {orders.length || expenses.length || advertising.length ? (
            <ul className="grid gap-3 text-sm text-slate-600">
              {[
                ...orders.map((order) => ({ date: order.date, label: `Order ${order.id} • ${order.status}` })),
                ...expenses.map((expense) => ({ date: expense.date, label: `Expense • ${expense.category} • ${money(expense.amount)}` })),
                ...advertising.map((record) => ({ date: record.date, label: `Campaign • ${record.campaignName} • ${money(record.adSpend)}` })),
              ]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 6)
                .map((activity, index) => (
                  <li key={`${activity.date}-${activity.label}-${index}`} className="flex justify-between gap-4">
                    <span>{activity.label}</span><time className="shrink-0 text-slate-400">{activity.date}</time>
                  </li>
                ))}
            </ul>
          ) : (
            <EmptyState title="No recent activity" text="New orders, expenses and campaigns will appear here." />
          )}
        </Card>
      </div>

      <div className="two-column align-start">
        <Card>
          <CardHeader
            title={`${summaryPeriod === 'month' ? 'Monthly' : 'Yearly'} summary`}
            description="Calculated from all stored orders, expenses and included campaign ad spend."
            action={
              <div className="flex gap-2">
                <Button variant={summaryPeriod === 'month' ? 'primary' : 'secondary'} onClick={() => setSummaryPeriod('month')}>Monthly</Button>
                <Button variant={summaryPeriod === 'year' ? 'primary' : 'secondary'} onClick={() => setSummaryPeriod('year')}>Yearly</Button>
              </div>
            }
          />
          {periods.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Period</th><th>Revenue</th><th>Global expenses</th><th>Net profit</th><th>Orders</th></tr></thead>
                <tbody>
                  {periods.map((period) => (
                    <tr key={period.key}>
                      <td><strong>{period.label}</strong></td>
                      <td>{money(period.revenue)}</td>
                      <td>{money(period.expenses)}</td>
                      <td className={period.netProfit >= 0 ? 'positive' : 'negative'}>{money(period.netProfit)}</td>
                      <td>{period.totalOrders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No period summary yet" text="Add orders or expenses to build your monthly and yearly history." />
          )}
        </Card>

        <Card>
          <CardHeader title="Needs attention" description="Stock and order actions from your real records." />
          <ul className="grid gap-3 text-sm text-slate-600">
            <li className="flex gap-3"><ClipboardList className="shrink-0 text-blue-600" size={19} /><span><strong className="text-slate-950">{summary.pendingOrders}</strong> orders still need completion in the selected period.</span></li>
            <li className="flex gap-3"><Boxes className="shrink-0 text-amber-600" size={19} /><span><strong className="text-slate-950">{lowStock.length}</strong> products are at or below minimum stock.</span></li>
            {lowStock.slice(0, 5).map((product) => (
              <li key={product.id} className="ml-8">{product.name}: {product.currentStock} left</li>
            ))}
            <li className="flex gap-3"><ReceiptText className="shrink-0 text-emerald-600" size={19} /><span>Return loss in this period is <strong className="text-slate-950">{money(summary.returnLoss)}</strong>.</span></li>
            <li className="flex gap-3"><TrendingUp className="shrink-0 text-blue-600" size={19} /><span>Average delivered order value is <strong className="text-slate-950">{money(summary.averageOrderValue)}</strong>.</span></li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

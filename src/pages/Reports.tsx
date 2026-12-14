import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarRange, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import {
  downloadCsv,
  downloadPdfReport,
  loadReportData,
  reportRows,
  type ReportData,
} from '../services/reportService';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field } from '../components/forms/Field';
import { today } from '../utils/format';

type Period = 'all' | 'month' | 'year' | 'custom';

export function Reports() {
  const [data, setData] = useState<ReportData>({ orders: [], expenses: [], products: [], advertising: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<Period>('month');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [year, setYear] = useState(today().slice(0, 4));
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [message, setMessage] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadReportData());
      setError('');
    } catch {
      setError('Report data could not be loaded from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const range = useMemo(() => {
    if (period === 'month') {
      const [y, m] = month.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      return { start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` };
    }
    if (period === 'year') return { start: `${year}-01-01`, end: `${year}-12-31` };
    if (period === 'custom') return { start, end };
    return {};
  }, [period, month, year, start, end]);

  const rows = useMemo(() => reportRows(data, range), [data, range]);
  const analytics = rows.analytics;
  const suffix = period === 'month' ? month : period === 'year' ? year : today();
  const csv = (name: string, records: Array<Record<string, unknown>>) => {
    if (!records.length) {
      setMessage('There are no records to export for this selection.');
      return;
    }
    downloadCsv(`profitpilot-${name}-${suffix}.csv`, records);
    setMessage(`${name} CSV downloaded. It can be opened in Excel or Google Sheets.`);
    notifyMeaningfulAction('Reports', `downloaded-${name}-csv`);
  };

  if (loading) return <div className="panel"><p className="muted">Loading reports…</p></div>;
  if (error) return <EmptyState title="Reports could not load" text={error} action={<Button onClick={() => void reload()}>Try again</Button>} />;

  return (
    <div className="page">
      <Card>
        <CardHeader title="Report period" description="Choose a month, year, custom range or all saved records." />
        <div className="form-grid three">
          <Field label="Period">
            <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              <option value="month">Monthly report</option>
              <option value="year">Yearly report</option>
              <option value="custom">Custom date range</option>
              <option value="all">All time</option>
            </select>
          </Field>
          {period === 'month' ? (
            <Field label="Month"><input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></Field>
          ) : null}
          {period === 'year' ? (
            <Field label="Year"><input type="number" min="2000" max="2100" value={year} onChange={(event) => setYear(event.target.value)} /></Field>
          ) : null}
          {period === 'custom' ? (
            <>
              <Field label="Start date"><input type="date" value={start} max={end || undefined} onChange={(event) => setStart(event.target.value)} /></Field>
              <Field label="End date"><input type="date" value={end} min={start || undefined} onChange={(event) => setEnd(event.target.value)} /></Field>
            </>
          ) : null}
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Realized revenue', formatMoney(analytics.revenue), 'Delivered orders only'],
          ['Net profit', formatMoney(analytics.profit), `${analytics.margin.toFixed(1)}% margin`],
          ['Global expenses', formatMoney(analytics.expenseTotal), 'Selected period'],
          ['Orders', String(analytics.totalOrders), `${analytics.deliveredOrders} delivered, ${analytics.returnedOrders} returned`],
        ].map(([label, value, hint]) => (
          <article key={label} className="stat-card tone-blue">
            <span>{label}</span><strong>{value}</strong><small>{hint}</small>
          </article>
        ))}
      </section>

      <Card>
        <CardHeader title="Download and print" description="PDF and Excel-compatible CSV files are generated locally in your browser." />
        <div className="button-row">
          <Button onClick={() => void downloadPdfReport(data, range).then(() => { setMessage('PDF report downloaded.'); notifyMeaningfulAction('Reports', 'downloaded-pdf-report'); })}>
            <FileText size={17} /> PDF report
          </Button>
          <Button variant="secondary" onClick={() => csv('summary', rows.summary)}><FileSpreadsheet size={17} /> Summary CSV</Button>
          <Button variant="secondary" onClick={() => csv('orders', rows.orders)}><Download size={17} /> Orders CSV</Button>
          <Button variant="secondary" onClick={() => csv('products', rows.products)}><Download size={17} /> Inventory CSV</Button>
          <Button variant="secondary" onClick={() => csv('expenses', rows.expenses)}><Download size={17} /> Expenses CSV</Button>
          <Button variant="secondary" onClick={() => csv('advertising', rows.advertising)}><Download size={17} /> Advertising CSV</Button>
          <Button variant="secondary" onClick={() => csv('monthly', rows.monthly)}><CalendarRange size={17} /> Monthly CSV</Button>
          <Button variant="secondary" onClick={() => window.print()}><Printer size={17} /> Print report page</Button>
        </div>
        {message ? <p className="notice mt-4" role="status">{message}</p> : null}
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Monthly summary" description="Revenue, global expenses and net profit by month." />
          {rows.monthly.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Month</th><th>Revenue</th><th>Expenses</th><th>Net profit</th><th>Orders</th></tr></thead>
              <tbody>{rows.monthly.map((row) => (
                <tr key={String(row.Month)}>
                  <td><strong>{row.Month}</strong></td>
                  <td>{formatMoney(Number(row.Revenue))}</td>
                  <td>{formatMoney(Number(row['Global expenses']))}</td>
                  <td className={Number(row['Net profit']) >= 0 ? 'positive' : 'negative'}>{formatMoney(Number(row['Net profit']))}</td>
                  <td>{row.Orders}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <EmptyState title="No monthly records" text="No orders or expenses fall inside this report period." />}
        </Card>

        <Card>
          <CardHeader title="Product report" description="Delivered product quantity, revenue and gross profit." />
          {rows.productPerformance.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Product</th><th>Qty</th><th>Revenue</th><th>Gross profit</th></tr></thead>
              <tbody>{rows.productPerformance.map((row) => (
                <tr key={String(row.Product)}>
                  <td><strong>{row.Product}</strong></td><td>{row.Quantity}</td>
                  <td>{formatMoney(Number(row.Revenue))}</td>
                  <td className={Number(row['Gross profit']) >= 0 ? 'positive' : 'negative'}>{formatMoney(Number(row['Gross profit']))}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <EmptyState title="No delivered product sales" text="Delivered orders will appear in this report automatically." />}
        </Card>

        <Card>
          <CardHeader title="Expense report" description="Global expense totals by category." />
          {rows.expenseCategories.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Category</th><th>Amount</th><th>Share</th></tr></thead>
              <tbody>{rows.expenseCategories.map((row) => (
                <tr key={String(row.Category)}>
                  <td><strong>{row.Category}</strong></td>
                  <td>{formatMoney(Number(row.Amount))}</td>
                  <td>{row['Share %']}%</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <EmptyState title="No expenses in this period" text="Global expenses will appear here after they are added." />}
        </Card>

        <Card>
          <CardHeader title="Business summary" description="Key figures included in the PDF report." />
          <dl className="breakdown">
            <div><dt>Average order value</dt><dd>{formatMoney(analytics.averageOrderValue)}</dd></div>
            <div><dt>Return rate</dt><dd>{analytics.returnRate.toFixed(1)}%</dd></div>
            <div><dt>Return loss</dt><dd>{formatMoney(analytics.returnLoss)}</dd></div>
            <div><dt>Advertising spend</dt><dd>{formatMoney(analytics.adSpend)}</dd></div>
            <div><dt>ROAS</dt><dd>{analytics.roas.toFixed(2)}</dd></div>
            <div><dt>Inventory value</dt><dd>{formatMoney(analytics.inventoryValue)}</dd></div>
            <div className="total"><dt>Net profit</dt><dd>{formatMoney(analytics.profit)}</dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

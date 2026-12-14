import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useMemo, useState } from 'react';
import { Pencil, ReceiptText, Search, Trash2, X } from 'lucide-react';
import type { Expense } from '../domain/types';
import { useExpenses } from '../hooks/useExpenses';
import type { ExpenseInput } from '../services/expenseService';
import { totalExpenses } from '../calculations/finance';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field, NumberInput } from '../components/forms/Field';
import { today } from '../utils/format';

const blank = (): ExpenseInput => ({ date: today(), category: 'Advertising', amount: 0, note: '' });
type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export function Expenses() {
  const { expenses, categories, loading, error, reload, save, remove } = useExpenses();
  const [form, setForm] = useState<ExpenseInput>(() => blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [sort, setSort] = useState<SortKey>('date-desc');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses
      .filter(
        (expense) =>
          (categoryFilter === 'all' || expense.category === categoryFilter) &&
          (!monthFilter || expense.date.startsWith(monthFilter)) &&
          `${expense.category} ${expense.note}`.toLowerCase().includes(query),
      )
      .sort((a, b) => {
        if (sort === 'date-asc') return a.date.localeCompare(b.date);
        if (sort === 'amount-desc') return b.amount - a.amount;
        if (sort === 'amount-asc') return a.amount - b.amount;
        return b.date.localeCompare(a.date);
      });
  }, [expenses, search, categoryFilter, monthFilter, sort]);

  const thisMonth = today().slice(0, 7);
  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((expense) => {
      const key = expense.date.slice(0, 7);
      map.set(key, (map.get(key) ?? 0) + expense.amount);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);
  }, [expenses]);
  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    visible.forEach((expense) => map.set(expense.category, (map.get(expense.category) ?? 0) + expense.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [visible]);

  const reset = () => {
    setForm(blank());
    setEditingId(null);
  };
  const submit = async () => {
    setSaving(true);
    setMessage('');
    try {
      await save(form, editingId ?? undefined);
      setMessage(editingId ? 'Expense updated successfully.' : 'Expense added successfully.');
      notifyMeaningfulAction('Expenses', editingId ? 'updated-expense' : 'added-expense');
      reset();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Expense could not be saved.');
    } finally {
      setSaving(false);
    }
  };
  const edit = (expense: Expense) => {
    setEditingId(expense.id);
    setForm({ date: expense.date, category: expense.category, amount: expense.amount, note: expense.note });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) return <div className="panel"><p className="muted">Loading expenses…</p></div>;
  if (error) return <EmptyState title="Expenses could not load" text={error} action={<Button onClick={() => void reload()}>Try again</Button>} />;

  return (
    <div className="page">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total expenses', formatMoney(totalExpenses(expenses)), 'All saved records'],
          ['This month', formatMoney(totalExpenses(expenses.filter((expense) => expense.date.startsWith(thisMonth)))), thisMonth],
          ['Filtered total', formatMoney(totalExpenses(visible)), `${visible.length} records shown`],
          ['Categories used', String(new Set(expenses.map((expense) => expense.category)).size), 'Expense categories'],
        ].map(([label, value, hint]) => (
          <article key={label} className="stat-card tone-blue">
            <span>{label}</span><strong>{value}</strong><small>{hint}</small>
          </article>
        ))}
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader
            title={editingId ? 'Edit expense' : 'Add expense'}
            description="Global business expenses are separate from order-level delivery, COD and advertising allocation."
            action={editingId ? <Button variant="secondary" onClick={reset}><X size={16} /> Cancel edit</Button> : undefined}
          />
          <div className="form-grid">
            <Field label="Date">
              <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
            </Field>
            <Field label="Category">
              <input list="expense-categories" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
              <datalist id="expense-categories">
                {categories.map((category) => <option key={category} value={category} />)}
              </datalist>
            </Field>
            <Field label="Amount (৳)">
              <NumberInput value={form.amount} onChange={(amount) => setForm({ ...form, amount })} />
            </Field>
            <Field label="Note">
              <input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="What was this expense for?" />
            </Field>
          </div>
          <div className="button-row">
            <Button onClick={() => void submit()} disabled={saving}>
              <ReceiptText size={17} /> {saving ? 'Saving…' : editingId ? 'Save expense changes' : 'Add expense'}
            </Button>
          </div>
          {message ? <p className="notice mt-4" role="status">{message}</p> : null}
        </Card>

        <Card>
          <CardHeader title="Monthly expenses" description="Latest 12 months with records." />
          {monthly.length ? (
            <dl className="breakdown">
              {monthly.map(([month, amount]) => (
                <div key={month}><dt>{month}</dt><dd>{formatMoney(amount)}</dd></div>
              ))}
            </dl>
          ) : <EmptyState title="No monthly records" text="Add an expense to see monthly totals." />}
        </Card>
      </div>

      <Card>
        <CardHeader title={`Expense history (${visible.length})`} description="Search and filter by category or month." />
        <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_190px_170px_190px]">
          <label className="relative">
            <span className="sr-only">Search expenses</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search category or note…" />
          </label>
          <select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <input aria-label="Filter by month" type="month" value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)} />
          <select aria-label="Sort expenses" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Highest amount</option>
            <option value="amount-asc">Lowest amount</option>
          </select>
        </div>

        {categoryTotals.length ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {categoryTotals.map(([category, amount]) => (
              <Badge key={category} tone="blue">{category}: {formatMoney(amount)}</Badge>
            ))}
          </div>
        ) : null}

        {visible.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th><th>Actions</th></tr></thead>
              <tbody>
                {visible.map((expense) => (
                  <tr key={expense.id}>
                    <td>{expense.date}</td>
                    <td><Badge tone="blue">{expense.category}</Badge></td>
                    <td>{expense.note || '—'}</td>
                    <td><strong>{formatMoney(expense.amount)}</strong></td>
                    <td>
                      <div className="row-actions">
                        <button type="button" onClick={() => edit(expense)} aria-label={`Edit ${expense.category} expense`}><Pencil size={16} /></button>
                        <button type="button" className="danger-button" onClick={() => setDeleteTarget(expense)} aria-label={`Delete ${expense.category} expense`}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={expenses.length ? 'No expenses match your filters' : 'No expenses yet'}
            text={expenses.length ? 'Try another search, category or month.' : 'Add packaging, salary, software and other global business costs above.'}
          />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this expense?"
        description={deleteTarget ? `${deleteTarget.category} — ${formatMoney(deleteTarget.amount)} on ${deleteTarget.date} will be permanently deleted.` : ''}
        confirmLabel="Delete expense"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          void remove(deleteTarget.id)
            .then(() => {
              setMessage('Expense deleted.');
              setDeleteTarget(null);
            })
            .catch(() => setMessage('Expense could not be deleted.'));
        }}
      />
    </div>
  );
}

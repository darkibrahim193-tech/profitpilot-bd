import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useMemo, useState } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { Order, OrderItem, OrderStatus } from '../domain/types';
import { useOrders } from '../hooks/useOrders';
import { generateOrderId, type OrderInput } from '../services/orderService';
import { orderNetProfit, orderRevenue } from '../calculations/finance';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field, NumberInput } from '../components/forms/Field';
import { today, uid } from '../utils/format';

const statuses: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'returned', label: 'Returned' },
];

const statusTone = (status: OrderStatus) =>
  status === 'delivered'
    ? 'green'
    : status === 'returned' || status === 'cancelled'
      ? 'red'
      : status === 'shipped' || status === 'processing'
        ? 'blue'
        : 'amber';

const blankItem = (orderId: string): OrderItem => ({
  id: uid(),
  orderId,
  productName: '',
  quantity: 1,
  sellingPrice: 0,
  purchaseCost: 0,
});

const blankOrder = (): OrderInput => {
  const id = generateOrderId();
  return {
    id,
    date: today(),
    customerReference: '',
    items: [blankItem(id)],
    deliveryCost: 120,
    codFee: 0,
    advertisingCost: 0,
    otherCost: 0,
    status: 'pending',
  };
};

type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'profit-desc';

export function Orders() {
  const { orders, products, loading, error, reload, save, changeStatus, remove } = useOrders();
  const [form, setForm] = useState<OrderInput>(() => blankOrder());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [sort, setSort] = useState<SortKey>('date-desc');
  const [selected, setSelected] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = orders.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const text = `${order.id} ${order.customerReference} ${order.items.map((item) => item.productName).join(' ')}`.toLowerCase();
      return matchesStatus && text.includes(query);
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'date-asc') return a.date.localeCompare(b.date);
      if (sort === 'amount-desc') return orderRevenue(b) - orderRevenue(a);
      if (sort === 'amount-asc') return orderRevenue(a) - orderRevenue(b);
      if (sort === 'profit-desc') return orderNetProfit(b) - orderNetProfit(a);
      return b.date.localeCompare(a.date);
    });
  }, [orders, search, sort, statusFilter]);

  const summary = useMemo(
    () => ({
      total: orders.length,
      delivered: orders.filter((order) => order.status === 'delivered').length,
      pending: orders.filter((order) => ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status)).length,
      returned: orders.filter((order) => order.status === 'returned').length,
    }),
    [orders],
  );

  const resetForm = () => {
    setForm(blankOrder());
    setEditingId(null);
  };

  const updateItem = (index: number, patch: Partial<OrderItem>) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch, orderId: current.id } : item,
      ),
    }));

  const chooseProduct = (index: number, productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      updateItem(index, { productId: undefined });
      return;
    }
    updateItem(index, {
      productId: product.id,
      productName: product.name,
      sellingPrice: product.sellingPrice,
      purchaseCost: product.purchasePrice,
    });
  };

  const submit = async () => {
    setSaving(true);
    setMessage('');
    try {
      await save(form, editingId ?? undefined);
      setMessage(editingId ? 'Order updated successfully.' : 'Order created successfully.');
      notifyMeaningfulAction('Orders Management', editingId ? 'updated-order' : 'created-order');
      resetForm();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Order could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (order: Order) => {
    setEditingId(order.id);
    setForm({
      id: order.id,
      date: order.date,
      customerReference: order.customerReference,
      items: order.items.map((item) => ({ ...item })),
      deliveryCost: order.deliveryCost,
      codFee: order.codFee,
      advertisingCost: order.advertisingCost,
      otherCost: order.otherCost,
      status: order.status,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStatus = async (order: Order, status: OrderStatus) => {
    try {
      await changeStatus(order.id, status);
      setMessage(`Order ${order.id} marked as ${status}.`);
      if (selected?.id === order.id) setSelected({ ...order, status });
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Status could not be changed.');
    }
  };

  if (loading) return <div className="panel"><p className="muted">Loading orders…</p></div>;
  if (error) {
    return (
      <EmptyState
        title="Orders could not load"
        text={error}
        action={<Button onClick={() => void reload()}>Try again</Button>}
      />
    );
  }

  return (
    <div className="page">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total orders', summary.total],
          ['Delivered', summary.delivered],
          ['In progress', summary.pending],
          ['Returned', summary.returned],
        ].map(([label, value]) => (
          <article key={label} className="stat-card tone-blue">
            <span>{label}</span>
            <strong>{value}</strong>
            <small>From your stored records</small>
          </article>
        ))}
      </section>

      <Card>
        <CardHeader
          title={editingId ? `Edit order ${editingId}` : 'Create order'}
          description="Historical prices stay saved. For partial delivery or return, set delivered and returned quantities; revenue and stock use the net delivered quantity."
          action={editingId ? <Button variant="secondary" onClick={resetForm}><X size={16} /> Cancel edit</Button> : undefined}
        />
        <div className="form-grid three">
          <Field label="Unique order ID">
            <input value={form.id} onChange={(event) => setForm({ ...form, id: event.target.value })} />
          </Field>
          <Field label="Order date">
            <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          </Field>
          <Field label="Customer reference">
            <input
              value={form.customerReference}
              onChange={(event) => setForm({ ...form, customerReference: event.target.value })}
              placeholder="Name, phone or reference"
            />
          </Field>
          <Field label="Order status">
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as OrderStatus })}>
              {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </Field>
          {([
            ['deliveryCost', 'Delivery cost (৳)'],
            ['codFee', 'COD fee (৳)'],
            ['advertisingCost', 'Advertising allocation (৳)'],
            ['otherCost', 'Other expenses (৳)'],
          ] as Array<[keyof OrderInput, string]>).map(([key, label]) => (
            <Field key={key} label={label}>
              <NumberInput value={Number(form[key])} onChange={(value) => setForm({ ...form, [key]: value })} />
            </Field>
          ))}
        </div>

        <div className="grid gap-4">
          {form.items.map((item, index) => (
            <fieldset key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <legend className="px-2 text-sm font-bold text-slate-700">Product item {index + 1}</legend>
              <div className="form-grid three">
                <Field label="Saved product">
                  <select value={item.productId ?? ''} onChange={(event) => chooseProduct(index, event.target.value)}>
                    <option value="">Manual product</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} — stock {product.currentStock}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Product name">
                  <input value={item.productName} onChange={(event) => updateItem(index, { productName: event.target.value })} />
                </Field>
                <Field label="Quantity">
                  <NumberInput value={item.quantity} onChange={(value) => updateItem(index, { quantity: value })} />
                </Field>
                <Field label="Delivered quantity">
                  <NumberInput
                    value={item.deliveredQuantity ?? item.quantity}
                    onChange={(value) => updateItem(index, { deliveredQuantity: value })}
                  />
                </Field>
                <Field label="Returned quantity">
                  <NumberInput
                    value={item.returnedQuantity ?? 0}
                    onChange={(value) => updateItem(index, { returnedQuantity: value })}
                  />
                </Field>
                <Field label="Selling price per unit (৳)">
                  <NumberInput value={item.sellingPrice} onChange={(value) => updateItem(index, { sellingPrice: value })} />
                </Field>
                <Field label="Purchase cost per unit (৳)">
                  <NumberInput value={item.purchaseCost} onChange={(value) => updateItem(index, { purchaseCost: value })} />
                </Field>
                <div className="flex items-end">
                  <Button
                    variant="danger"
                    disabled={form.items.length === 1}
                    onClick={() => setForm({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) })}
                  >
                    <Trash2 size={16} /> Remove item
                  </Button>
                </div>
              </div>
            </fieldset>
          ))}
        </div>

        <div className="button-row">
          <Button variant="secondary" onClick={() => setForm({ ...form, items: [...form.items, blankItem(form.id)] })}>
            <Plus size={17} /> Add another product
          </Button>
          <Button onClick={() => void submit()} disabled={saving}>
            <ShoppingBag size={17} /> {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create order'}
          </Button>
        </div>
        {message ? <p className="notice mt-4" role="status">{message}</p> : null}
      </Card>

      <Card>
        <CardHeader title={`Orders (${visibleOrders.length})`} description="Search, filter and sort your stored orders." />
        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_190px_210px]">
          <label className="relative">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, customer or product…" />
          </label>
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            <option value="all">All statuses</option>
            {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
          <select aria-label="Sort orders" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Highest revenue</option>
            <option value="amount-asc">Lowest revenue</option>
            <option value="profit-desc">Highest profit</option>
          </select>
        </div>

        {visibleOrders.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Order</th><th>Items</th><th>Revenue</th><th>Profit</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.id}</strong>
                      <small>{order.date}{order.customerReference ? ` • ${order.customerReference}` : ''}</small>
                    </td>
                    <td>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(', ')}</td>
                    <td>{formatMoney(orderRevenue(order))}</td>
                    <td className={orderNetProfit(order) >= 0 ? 'positive' : 'negative'}>{formatMoney(orderNetProfit(order))}</td>
                    <td>
                      <div className="grid gap-2">
                        <Badge tone={statusTone(order.status)}>{statuses.find((status) => status.value === order.status)?.label}</Badge>
                        <select
                          aria-label={`Change status for ${order.id}`}
                          value={order.status}
                          onChange={(event) => void handleStatus(order, event.target.value as OrderStatus)}
                        >
                          {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                        </select>
                      </div>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" onClick={() => setSelected(order)} aria-label={`View ${order.id}`}><Eye size={16} /></button>
                        <button type="button" onClick={() => edit(order)} aria-label={`Edit ${order.id}`}><Pencil size={16} /></button>
                        <button type="button" className="danger-button" onClick={() => setDeleteTarget(order)} aria-label={`Delete ${order.id}`}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={orders.length ? 'No orders match your filters' : 'No orders yet'}
            text={orders.length ? 'Try another search or status filter.' : 'Create your first order using the form above. It will appear on your dashboard automatically.'}
          />
        )}
      </Card>

      {selected ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="presentation" onMouseDown={() => setSelected(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Order details</p>
                <h2 id="order-details-title" className="mt-2 text-2xl font-extrabold">{selected.id}</h2>
                <p className="mt-1 text-sm text-slate-500">{selected.date} • {selected.customerReference || 'No customer reference'}</p>
              </div>
              <button type="button" className="secondary-button" onClick={() => setSelected(null)} aria-label="Close order details"><X size={17} /></button>
            </div>
            <div className="mt-5 grid gap-3">
              {selected.items.map((item) => (
                <div key={item.id} className="flex flex-wrap justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div><strong>{item.productName}</strong><small className="block text-slate-500">Ordered {item.quantity} • Delivered {item.deliveredQuantity ?? item.quantity} • Returned {item.returnedQuantity ?? 0}</small></div>
                  <div className="text-right"><strong>{formatMoney(item.sellingPrice * Math.max(0, Math.min(item.quantity, item.deliveredQuantity ?? item.quantity) - Math.min(item.deliveredQuantity ?? item.quantity, item.returnedQuantity ?? 0)))}</strong><small className="block text-slate-500">Cost {formatMoney(item.purchaseCost * Math.max(0, Math.min(item.quantity, item.deliveredQuantity ?? item.quantity) - Math.min(item.deliveredQuantity ?? item.quantity, item.returnedQuantity ?? 0)))}</small></div>
                </div>
              ))}
            </div>
            <dl className="breakdown mt-5">
              <div><dt>Status</dt><dd>{statuses.find((status) => status.value === selected.status)?.label}</dd></div>
              <div><dt>Delivery cost</dt><dd>{formatMoney(selected.deliveryCost)}</dd></div>
              <div><dt>COD fee</dt><dd>{formatMoney(selected.codFee)}</dd></div>
              <div><dt>Advertising allocation</dt><dd>{formatMoney(selected.advertisingCost)}</dd></div>
              <div><dt>Other expenses</dt><dd>{formatMoney(selected.otherCost)}</dd></div>
              <div><dt>Realized revenue</dt><dd>{formatMoney(orderRevenue(selected))}</dd></div>
              <div className="total"><dt>Order profit</dt><dd>{formatMoney(orderNetProfit(selected))}</dd></div>
            </dl>
          </section>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete order ${deleteTarget?.id ?? ''}?`}
        description="This permanently deletes the order. If it was delivered, linked product stock will be restored."
        confirmLabel="Delete order"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          void remove(deleteTarget.id)
            .then(() => {
              setMessage(`Order ${deleteTarget.id} deleted.`);
              setDeleteTarget(null);
              if (selected?.id === deleteTarget.id) setSelected(null);
            })
            .catch(() => setMessage('Order could not be deleted.'));
        }}
      />
    </div>
  );
}

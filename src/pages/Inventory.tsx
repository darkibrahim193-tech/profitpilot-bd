import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Pencil,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { Product } from '../domain/types';
import { useInventory } from '../hooks/useInventory';
import { generateProductId, type ProductInput } from '../services/inventoryService';
import { inventoryValuation, potentialInventoryRevenue } from '../calculations/finance';
import { formatMoney } from '../calculations/money';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field, NumberInput } from '../components/forms/Field';

const blankProduct = (): ProductInput => ({
  id: generateProductId(),
  name: '',
  category: 'General',
  purchasePrice: 0,
  sellingPrice: 0,
  currentStock: 0,
  minimumStock: 5,
});

type SortKey = 'name' | 'stock-low' | 'stock-high' | 'value-high';

export function Inventory() {
  const { products, movements, loading, error, reload, save, adjust, remove } = useInventory();
  const [form, setForm] = useState<ProductInput>(() => blankProduct());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortKey>('name');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<'stock-in' | 'stock-out'>('stock-in');
  const [adjustQuantity, setAdjustQuantity] = useState(1);
  const [adjustNote, setAdjustNote] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  );
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter(
      (product) =>
        (category === 'all' || product.category === category) &&
        `${product.id} ${product.name} ${product.category}`.toLowerCase().includes(query),
    );
    return [...filtered].sort((a, b) => {
      if (sort === 'stock-low') return a.currentStock - b.currentStock;
      if (sort === 'stock-high') return b.currentStock - a.currentStock;
      if (sort === 'value-high') return b.currentStock * b.purchasePrice - a.currentStock * a.purchasePrice;
      return a.name.localeCompare(b.name);
    });
  }, [products, search, category, sort]);
  const lowStock = products.filter((product) => product.currentStock <= product.minimumStock);

  const resetForm = () => {
    setForm(blankProduct());
    setEditingId(null);
  };

  const submit = async () => {
    setSaving(true);
    setMessage('');
    try {
      await save(form, editingId ?? undefined);
      setMessage(editingId ? 'Product updated successfully.' : 'Product added successfully.');
      notifyMeaningfulAction('Inventory Management', editingId ? 'updated-product' : 'added-product');
      resetForm();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Product could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      currentStock: product.currentStock,
      minimumStock: product.minimumStock,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdjust = (product: Product, type: 'stock-in' | 'stock-out') => {
    setAdjustTarget(product);
    setAdjustType(type);
    setAdjustQuantity(1);
    setAdjustNote('');
  };

  const submitAdjust = async () => {
    if (!adjustTarget) return;
    try {
      await adjust(adjustTarget.id, adjustType, adjustQuantity, adjustNote);
      setMessage(
        `${adjustType === 'stock-in' ? 'Stock added to' : 'Stock removed from'} ${adjustTarget.name}.`,
      );
      setAdjustTarget(null);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Stock could not be updated.');
    }
  };

  if (loading) return <div className="panel"><p className="muted">Loading inventory…</p></div>;
  if (error) {
    return <EmptyState title="Inventory could not load" text={error} action={<Button onClick={() => void reload()}>Try again</Button>} />;
  }

  return (
    <div className="page">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Products', String(products.length), 'Saved inventory items'],
          ['Inventory value', formatMoney(inventoryValuation(products)), 'At purchase price'],
          ['Potential revenue', formatMoney(potentialInventoryRevenue(products)), 'If current stock sells'],
          ['Low stock alerts', String(lowStock.length), 'At or below minimum stock'],
        ].map(([label, value, hint]) => (
          <article key={label} className="stat-card tone-blue">
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </section>

      {lowStock.length ? (
        <section className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900" role="alert">
          <TriangleAlert className="mt-0.5 shrink-0" size={21} aria-hidden="true" />
          <div>
            <strong>Low stock needs attention</strong>
            <p className="mt-1 text-sm leading-6">
              {lowStock.map((product) => `${product.name} (${product.currentStock} left)`).join(', ')}
            </p>
          </div>
        </section>
      ) : null}

      <Card>
        <CardHeader
          title={editingId ? `Edit ${form.name || 'product'}` : 'Add product'}
          description="Stock changes made here are recorded in movement history."
          action={editingId ? <Button variant="secondary" onClick={resetForm}><X size={16} /> Cancel edit</Button> : undefined}
        />
        <div className="form-grid three">
          <Field label="Product ID">
            <input value={form.id} onChange={(event) => setForm({ ...form, id: event.target.value })} />
          </Field>
          <Field label="Product name">
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Example: Wireless Earbuds" />
          </Field>
          <Field label="Category">
            <input list="inventory-categories" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            <datalist id="inventory-categories">
              {categories.map((item) => <option key={item} value={item} />)}
            </datalist>
          </Field>
          {([
            ['purchasePrice', 'Purchase price (৳)'],
            ['sellingPrice', 'Selling price (৳)'],
            ['currentStock', 'Current stock'],
            ['minimumStock', 'Minimum stock alert'],
          ] as Array<[keyof ProductInput, string]>).map(([key, label]) => (
            <Field key={key} label={label}>
              <NumberInput value={Number(form[key])} onChange={(value) => setForm({ ...form, [key]: value })} />
            </Field>
          ))}
        </div>
        <div className="button-row">
          <Button onClick={() => void submit()} disabled={saving}>
            <Boxes size={17} /> {saving ? 'Saving…' : editingId ? 'Save product changes' : 'Add product'}
          </Button>
        </div>
        {message ? <p className="notice mt-4" role="status">{message}</p> : null}
      </Card>

      <Card>
        <CardHeader title={`Stock list (${visibleProducts.length})`} description="Search, filter and manage current stock." />
        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_190px_210px]">
          <label className="relative">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, product or category…" />
          </label>
          <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="name">Name A–Z</option>
            <option value="stock-low">Lowest stock</option>
            <option value="stock-high">Highest stock</option>
            <option value="value-high">Highest stock value</option>
          </select>
        </div>

        {visibleProducts.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Product</th><th>Purchase</th><th>Selling</th><th>Unit profit</th><th>Stock</th><th>Stock value</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                      <small>{product.id} • {product.category}</small>
                    </td>
                    <td>{formatMoney(product.purchasePrice)}</td>
                    <td>{formatMoney(product.sellingPrice)}</td>
                    <td className={product.sellingPrice - product.purchasePrice >= 0 ? 'positive' : 'negative'}>
                      {formatMoney(product.sellingPrice - product.purchasePrice)}
                    </td>
                    <td>
                      <Badge tone={product.currentStock <= product.minimumStock ? 'amber' : 'green'}>
                        {product.currentStock} in stock
                      </Badge>
                      <small>Alert at {product.minimumStock}</small>
                    </td>
                    <td>{formatMoney(product.currentStock * product.purchasePrice)}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" onClick={() => openAdjust(product, 'stock-in')} aria-label={`Stock in ${product.name}`} title="Stock in">
                          <ArrowDownToLine size={16} />
                        </button>
                        <button type="button" onClick={() => openAdjust(product, 'stock-out')} aria-label={`Stock out ${product.name}`} title="Stock out">
                          <ArrowUpFromLine size={16} />
                        </button>
                        <button type="button" onClick={() => edit(product)} aria-label={`Edit ${product.name}`}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" className="danger-button" onClick={() => setDeleteTarget(product)} aria-label={`Delete ${product.name}`}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={products.length ? 'No products match your filters' : 'No products yet'}
            text={products.length ? 'Try another search or category.' : 'Add your first product above. It will then be available in Orders and the Profit Calculator.'}
          />
        )}
      </Card>

      <Card>
        <CardHeader title="Stock movement history" description="Opening stock, stock in/out, sales, returns and adjustments." />
        {movements.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Product</th><th>Movement</th><th>Quantity</th><th>Note</th></tr></thead>
              <tbody>
                {movements.slice(0, 50).map((movement) => (
                  <tr key={movement.id}>
                    <td>{movement.date}</td>
                    <td><strong>{movement.productName}</strong><small>{movement.productId}</small></td>
                    <td><Badge tone={movement.type === 'stock-out' || movement.type === 'sale' ? 'amber' : 'blue'}>{movement.type.replace('-', ' ')}</Badge></td>
                    <td>{movement.quantity}</td>
                    <td>{movement.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No stock movements yet" text="Stock changes will be recorded here automatically." />
        )}
      </Card>

      {adjustTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="presentation" onMouseDown={() => setAdjustTarget(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-adjust-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">{adjustType === 'stock-in' ? 'Stock in' : 'Stock out'}</p>
                <h2 id="stock-adjust-title" className="mt-2 text-xl font-extrabold">{adjustTarget.name}</h2>
                <p className="mt-1 text-sm text-slate-500">Current stock: {adjustTarget.currentStock}</p>
              </div>
              <button type="button" className="secondary-button" onClick={() => setAdjustTarget(null)} aria-label="Close stock adjustment"><X size={17} /></button>
            </div>
            <div className="form-grid">
              <Field label="Quantity">
                <NumberInput value={adjustQuantity} onChange={setAdjustQuantity} />
              </Field>
              <Field label="Note">
                <input value={adjustNote} onChange={(event) => setAdjustNote(event.target.value)} placeholder="Reason for this change" />
              </Field>
            </div>
            <div className="button-row justify-end">
              <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
              <Button onClick={() => void submitAdjust()}>
                {adjustType === 'stock-in' ? 'Add stock' : 'Remove stock'}
              </Button>
            </div>
          </section>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? 'product'}?`}
        description="The product will be removed from inventory. Past orders keep their saved product name, prices and costs, and movement history is preserved."
        confirmLabel="Delete product"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          void remove(deleteTarget.id)
            .then(() => {
              setMessage(`${deleteTarget.name} deleted from inventory.`);
              setDeleteTarget(null);
            })
            .catch(() => setMessage('Product could not be deleted.'));
        }}
      />
    </div>
  );
}

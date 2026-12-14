import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { calculateAdvertising, type AdvertisingInput } from '../calculations/courierAds';
import { formatMoney } from '../calculations/money';
import { db } from '../db/database';
import { advertisingSchema } from '../domain/schemas';
import type { AdvertisingRecord } from '../domain/types';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field, NumberInput } from '../components/forms/Field';
import { today, uid } from '../utils/format';

interface CampaignForm extends AdvertisingInput {
  date: string;
  campaignName: string;
  includeInNetProfit: boolean;
}

const defaultForm = (): CampaignForm => ({
  date: today(),
  campaignName: '',
  adSpend: 3000,
  attributedRevenue: 38700,
  orders: 30,
  deliveredOrders: 24,
  clicks: 1500,
  impressions: 50000,
  profitBeforeAds: 12000,
  includeInNetProfit: true,
});

export function AdsCalculator() {
  const [form, setForm] = useState<CampaignForm>(() => defaultForm());
  const [records, setRecords] = useState<AdvertisingRecord[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdvertisingRecord | null>(null);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [monthFilter, setMonthFilter] = useState('all');

  const reload = useCallback(async () => {
    const saved = await db.advertisingRecords.toArray();
    setRecords(saved.sort((a, b) => b.date.localeCompare(a.date)));
  }, []);

  useEffect(() => {
    void reload().catch(() => setMessage('Saved campaigns could not be loaded.'));
  }, [reload]);

  const validation = advertisingSchema.safeParse(form);
  const result = useMemo(() => calculateAdvertising(form), [form]);
  const setNumber = (key: keyof AdvertisingInput) => (value: number) =>
    setForm((current) => ({ ...current, [key]: value }));

  const saveRecord = async () => {
    if (!validation.success) {
      setMessage(validation.error.issues[0]?.message ?? 'Campaign information is invalid.');
      return;
    }
    const record: AdvertisingRecord = {
      id: editingId ?? uid(),
      date: form.date,
      campaignName: form.campaignName.trim(),
      adSpend: form.adSpend,
      attributedRevenue: form.attributedRevenue,
      orders: form.orders,
      deliveredOrders: form.deliveredOrders,
      clicks: form.clicks,
      impressions: form.impressions,
      includeInNetProfit: form.includeInNetProfit,
    };
    try {
      await db.advertisingRecords.put(record);
      await reload();
      setMessage(editingId ? 'Campaign record updated on this device.' : 'Campaign record saved on this device.');
      notifyMeaningfulAction('Ads Calculator', editingId ? 'updated-campaign' : 'saved-campaign');
      setEditingId(null);
    } catch {
      setMessage('Campaign record could not be saved.');
    }
  };

  const fields: Array<[keyof AdvertisingInput, string]> = [
    ['adSpend', 'Ad spend (৳)'],
    ['attributedRevenue', 'Attributed revenue (৳)'],
    ['orders', 'Orders from ads'],
    ['deliveredOrders', 'Delivered orders'],
    ['clicks', 'Clicks'],
    ['impressions', 'Impressions'],
    ['profitBeforeAds', 'Profit before ads (৳)'],
  ];

  return (
    <div className="page">
      <div className="grid items-start gap-5 xl:grid-cols-[1.05fr_.95fr]">
        <Card>
          <CardHeader
            title="Facebook campaign"
            description="Enter campaign numbers manually. Attributed revenue is the revenue you assign to this campaign, not a Facebook API result."
            action={
              <Button variant="secondary" onClick={() => { setForm(defaultForm()); setEditingId(null); }}>
                <RotateCcw size={16} /> Reset
              </Button>
            }
          />
          <div className="form-grid">
            <Field label="Campaign name">
              <input
                value={form.campaignName}
                onChange={(event) => setForm({ ...form, campaignName: event.target.value })}
                placeholder="Example: Earbuds — December campaign"
              />
            </Field>
            <Field label="Campaign date">
              <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
            </Field>
            {fields.map(([key, label]) => (
              <Field key={key} label={label}>
                <NumberInput value={form[key]} onChange={setNumber(key)} />
              </Field>
            ))}
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 font-semibold text-slate-700">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-blue-600"
                checked={form.includeInNetProfit}
                onChange={(event) => setForm({ ...form, includeInNetProfit: event.target.checked })}
              />
              <span>
                Include campaign spend in net profit
                <small className="mt-1 block font-normal leading-5 text-slate-500">
                  Keep this on when Ads is the only place this spend is recorded. Turn it off only
                  if the same spend is already included in order advertising costs or Expenses, so
                  it is never counted twice.
                </small>
              </span>
            </label>
          </div>
          <div className="button-row">
            <Button onClick={() => void saveRecord()} disabled={!validation.success}>
              <Save size={17} /> {editingId ? 'Update campaign record' : 'Save campaign record'}
            </Button>
            {editingId ? (
              <Button variant="secondary" onClick={() => { setForm(defaultForm()); setEditingId(null); }}>
                <X size={17} /> Cancel editing
              </Button>
            ) : null}
          </div>
          {!validation.success ? (
            <p className="notice mt-4" role="alert">{validation.error.issues[0]?.message}</p>
          ) : null}
          {message ? <p className="notice mt-4" role="status">{message}</p> : null}
        </Card>

        <div className="grid gap-5">
          <section className={`verdict ${result.netAfterAds > 0 ? 'profitable' : result.netAfterAds < 0 ? 'loss' : 'break-even'}`}>
            <span>Campaign result after ads</span>
            <strong>{formatMoney(result.netAfterAds)}</strong>
            <small>Profit before ads minus advertising spend</small>
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            {[
              ['ROAS', result.roas.toFixed(2), `Break-even ROAS ${result.breakEvenRoas.toFixed(2)}`],
              ['Cost per order', formatMoney(result.costPerOrder), 'Ad spend divided by orders'],
              ['Cost per delivered order', formatMoney(result.costPerDeliveredOrder), 'Ad spend divided by delivered orders'],
              ['Conversion rate', `${result.conversionRatePercent.toFixed(2)}%`, 'Orders divided by clicks'],
              ['Delivered conversion', `${result.deliveredConversionRatePercent.toFixed(2)}%`, 'Delivered orders divided by clicks'],
              ['CTR', `${result.ctrPercent.toFixed(2)}%`, 'Clicks divided by impressions'],
              ['Cost per click', formatMoney(result.costPerClick), 'Ad spend divided by clicks'],
              ['Cost per 1,000 impressions', formatMoney(result.costPerThousandImpressions), 'CPM'],
              ['Average attributed order', formatMoney(result.averageAttributedOrderValue), 'Attributed revenue per order'],
              ['Delivered rate', `${result.deliveredRatePercent.toFixed(1)}%`, 'Delivered share of ad orders'],
            ].map(([label, value, hint]) => (
              <article key={label} className="stat-card tone-blue">
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{hint}</small>
              </article>
            ))}
          </section>
        </div>
      </div>

      <Card>
        <CardHeader title={`Saved campaigns (${records.length})`} description="Campaign records stay in this browser's local database." />
        <div className="form-grid mb-5">
          <Field label="Filter by month">
            <select value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)}>
              <option value="all">All months</option>
              {[...new Set(records.map((record) => record.date.slice(0, 7)))].sort().reverse().map((month) => (
                <option key={month} value={month}>{month}</option>
              ))}
            </select>
          </Field>
        </div>
        {records.filter((record) => monthFilter === 'all' || record.date.startsWith(monthFilter)).length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Campaign</th><th>Spend</th><th>Attributed revenue</th><th>ROAS</th><th>Orders</th><th>Delivered</th><th>Net-profit accounting</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {records.filter((record) => monthFilter === 'all' || record.date.startsWith(monthFilter)).map((record) => {
                  const metrics = calculateAdvertising({ ...record, profitBeforeAds: 0 });
                  return (
                    <tr key={record.id}>
                      <td><strong>{record.campaignName}</strong><small>{record.date}</small></td>
                      <td>{formatMoney(record.adSpend)}</td>
                      <td>{formatMoney(record.attributedRevenue)}</td>
                      <td>{metrics.roas.toFixed(2)}</td>
                      <td>{record.orders}</td>
                      <td>{record.deliveredOrders}</td>
                      <td>{record.includeInNetProfit === false ? 'Already recorded elsewhere' : 'Included once'}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(record.id);
                              setForm((current) => ({
                                ...current,
                                date: record.date,
                                campaignName: record.campaignName,
                                adSpend: record.adSpend,
                                attributedRevenue: record.attributedRevenue,
                                orders: record.orders,
                                deliveredOrders: record.deliveredOrders,
                                clicks: record.clicks,
                                impressions: record.impressions,
                                includeInNetProfit: record.includeInNetProfit !== false,
                              }));
                            }}
                            aria-label={`Edit ${record.campaignName}`}
                          >
                            <Pencil size={16} />
                          </button>
                          <button type="button" className="danger-button" onClick={() => setDeleteTarget(record)} aria-label={`Delete ${record.campaignName}`}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={records.length ? "No campaigns in this month" : "No saved campaigns yet"} text={records.length ? "Choose another month to see saved campaigns." : "Calculate a campaign above, give it a name, then save the record."} />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.campaignName ?? 'campaign'}?`}
        description="This permanently deletes the saved advertising record from this device."
        confirmLabel="Delete campaign"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          void db.advertisingRecords
            .delete(deleteTarget.id)
            .then(reload)
            .then(() => {
              setMessage('Campaign record deleted.');
              setDeleteTarget(null);
            })
            .catch(() => setMessage('Campaign record could not be deleted.'));
        }}
      />
    </div>
  );
}

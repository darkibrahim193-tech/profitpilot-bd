import { loadRatingState, notifyMeaningfulAction, saveRatingState, type RatingState } from '../features/rating/ratingLogic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DatabaseBackup, ImageUp, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { defaultSettings, type AppSettings } from '../domain/types';
import { getSettings, saveSettings } from '../services/settingsService';
import {
  clearBusinessData,
  createBackup,
  parseBackup,
  restoreBackup,
  type ProfitPilotBackup,
} from '../services/backupService';
import { downloadBlob } from '../services/download';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/feedback/EmptyState';
import { Field, NumberInput } from '../components/forms/Field';
import { today } from '../utils/format';
import { APP_VERSION } from '../version';
import { DeveloperProfile } from '../components/branding/DeveloperBranding';
import { useSearchParams } from 'react-router-dom';

export function Settings() {
  const [form, setForm] = useState<AppSettings>(defaultSettings);
  const [categoriesText, setCategoriesText] = useState(defaultSettings.expenseCategories.join('\n'));
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [pendingRestore, setPendingRestore] = useState<ProfitPilotBackup | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [ratingState, setRatingState] = useState<RatingState>(() => loadRatingState());
  const fileRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const saved = await getSettings();
      setForm(saved);
      setCategoriesText(saved.expenseCategories.join('\n'));
    } catch {
      setMessage('Settings could not be loaded. Default settings are shown.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (searchParams.get('section') === 'developer-profile') {
      const timer = window.setTimeout(() => {
        document.getElementById('developer-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  const save = async () => {
    const categories = [...new Set(categoriesText.split('\n').map((item) => item.trim()).filter(Boolean))];
    try {
      const saved = await saveSettings({ ...form, expenseCategories: categories });
      setForm(saved);
      setCategoriesText(saved.expenseCategories.join('\n'));
      setMessage('Settings saved on this device.');
      notifyMeaningfulAction('Settings', 'saved-settings');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Settings could not be saved.');
    }
  };

  const chooseLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage('Choose an image file for the business logo.');
      return;
    }
    if (file.size > 512 * 1024) {
      setMessage('Logo image must be 512 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, logoDataUrl: String(reader.result ?? '') }));
      setMessage('Logo selected. Save settings to keep it.');
    };
    reader.onerror = () => setMessage('Logo image could not be read.');
    reader.readAsDataURL(file);
  };

  const downloadBackup = async () => {
    try {
      const backup = await createBackup();
      downloadBlob(
        `profitpilot-backup-${today()}.json`,
        JSON.stringify(backup, null, 2),
        'application/json;charset=utf-8',
      );
      setMessage('Full backup downloaded. Keep it somewhere safe.');
    } catch {
      setMessage('Backup could not be created.');
    }
  };

  const chooseBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      setPendingRestore(backup);
      setMessage('');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'This backup file is invalid.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  if (loading) return <div className="panel"><p className="muted">Loading settings…</p></div>;

  const numberFields: Array<[keyof AppSettings, string]> = [
    ['insideDhakaCharge', 'Inside Dhaka charge (৳)'],
    ['outsideDhakaCharge', 'Outside Dhaka charge (৳)'],
    ['extraKgCharge', 'Extra charge per additional kg (৳)'],
    ['codPercent', 'COD fee (%)'],
    ['codFixedCharge', 'COD fixed charge (৳)'],
    ['returnCharge', 'Return charge (৳)'],
  ];

  return (
    <div className="page">
      <div className="grid items-start gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="grid gap-5">
          <Card>
            <CardHeader title="Business profile" description="Used in reports and business records on this device." />
            <div className="form-grid">
              <Field label="Business name">
                <input value={form.businessName} onChange={(event) => setForm({ ...form, businessName: event.target.value })} />
              </Field>
              <Field label="Owner name">
                <input value={form.ownerName} onChange={(event) => setForm({ ...form, ownerName: event.target.value })} />
              </Field>
              <Field label="Currency code">
                <input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
              </Field>
              <Field label="Currency symbol">
                <input value={form.currencySymbol} onChange={(event) => setForm({ ...form, currencySymbol: event.target.value })} />
              </Field>
              <Field label="Date format">
                <select value={form.dateFormat} onChange={(event) => setForm({ ...form, dateFormat: event.target.value as AppSettings['dateFormat'] })}>
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </Field>
              <div className="flex items-end gap-3">
                {form.logoDataUrl ? (
                  <img src={form.logoDataUrl} alt="Business logo preview" className="h-14 w-14 rounded-xl border border-slate-200 object-cover" />
                ) : null}
                <label className="secondary-button cursor-pointer">
                  <ImageUp size={17} /> Choose logo
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => chooseLogo(event.target.files?.[0])} />
                </label>
                {form.logoDataUrl ? (
                  <Button variant="secondary" onClick={() => setForm({ ...form, logoDataUrl: '' })}>Remove logo</Button>
                ) : null}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Courier defaults" description="These rates are used by the Courier Calculator." />
            <div className="form-grid">
              {numberFields.map(([key, label]) => (
                <Field key={key} label={label}>
                  <NumberInput value={Number(form[key])} onChange={(value) => setForm({ ...form, [key]: value })} />
                </Field>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Expense categories" description="Write one category per line." />
            <Field label="Categories">
              <textarea rows={8} value={categoriesText} onChange={(event) => setCategoriesText(event.target.value)} />
            </Field>
            <div className="button-row">
              <Button onClick={() => void save()}><Save size={17} /> Save all settings</Button>
            </div>
            {message ? <p className="notice mt-4" role="status">{message}</p> : null}
          </Card>
        </div>

        <div className="grid gap-5">
          <Card>
            <CardHeader title="Backup and restore" description="Backup includes products, orders, stock movements, expenses, advertising records and settings." />
            <div className="button-row">
              <Button onClick={() => void downloadBackup()}><DatabaseBackup size={17} /> Download full backup</Button>
              <label className="secondary-button cursor-pointer">
                <Upload size={17} /> Restore backup
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(event) => void chooseBackup(event.target.files?.[0])}
                />
              </label>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-500">
              Restore first validates the complete file. Current data is replaced only after you confirm.
            </p>
          </Card>

          <Card>
            <CardHeader title="Privacy and local data" description="ProfitPilot BD works without an account or paid API." />
            <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
              <ShieldCheck className="mt-0.5 shrink-0" size={21} aria-hidden="true" />
              <p className="text-sm leading-6">
                Business records stay in this browser's IndexedDB database. They are not automatically
                synchronized to another phone or computer, and clearing browser site data can delete them.
                Download a backup regularly.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Rating prompts"
              description="Optional local feedback only. Ratings stay on this device and are not public or aggregated."
            />
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 font-semibold text-slate-700">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-blue-600"
                checked={ratingState.enabled}
                onChange={(event) => {
                  const next = { ...loadRatingState(), enabled: event.target.checked };
                  setRatingState(saveRatingState(next));
                  setMessage(event.target.checked ? 'Rating prompts enabled.' : 'Rating prompts disabled.');
                }}
              />
              <span>
                Show occasional 5-star rating prompts
                <small className="mt-1 block font-normal leading-5 text-slate-500">
                  Prompts appear only after meaningful actions, with cooldown and
                  duplicate protection. Business records are never transmitted.
                </small>
              </span>
            </label>
            <p className="mt-4 text-sm text-slate-500">
              {ratingState.rating
                ? `Your saved local rating: ${ratingState.rating} of 5 stars.`
                : 'No local rating saved on this device yet.'}
            </p>
            {ratingState.rating ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const next = { ...loadRatingState(), rating: null, ratedAt: null };
                  setRatingState(saveRatingState(next));
                  setMessage('Local rating cleared from this device.');
                }}
              >
                Clear local rating
              </Button>
            ) : null}
          </Card>

          <Card>
            <CardHeader title="Data controls" description="Settings stay saved when business records are cleared." />
            <Button variant="danger" onClick={() => setClearOpen(true)}>
              <Trash2 size={17} /> Clear business data
            </Button>
          </Card>

          <DeveloperProfile />

          <section className="panel credit-panel">
            <span>Created by</span>
            <strong>DARK IBRAHIM</strong>
            <p>Cyber Security Expert &amp; Bug Hunter • Cyber Security Tools Developer</p>
            <p>Application version {APP_VERSION} • Local-first static web app</p>
            <a href="https://t.me/Hunter_1B4H14" target="_blank" rel="noreferrer">Telegram @Hunter_1B4H14</a>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        title="Restore this backup?"
        description={pendingRestore ? `This replaces current data with ${pendingRestore.data.products.length} products, ${pendingRestore.data.orders.length} orders, ${pendingRestore.data.expenses.length} expenses and ${pendingRestore.data.advertisingRecords.length} advertising records from ${pendingRestore.exportedAt.slice(0, 10)}.` : ''}
        confirmLabel="Restore backup"
        onCancel={() => setPendingRestore(null)}
        onConfirm={() => {
          if (!pendingRestore) return;
          void restoreBackup(pendingRestore)
            .then(reload)
            .then(() => {
              setMessage('Backup restored successfully.');
              setPendingRestore(null);
            })
            .catch(() => setMessage('Backup could not be restored. Current data was not replaced.'));
        }}
      />
      <ConfirmDialog
        open={clearOpen}
        title="Clear all business data?"
        description="Products, orders, stock movements, expenses and advertising records will be permanently deleted from this browser. Settings will stay. Download a backup first if you may need this data."
        confirmLabel="Clear business data"
        onCancel={() => setClearOpen(false)}
        onConfirm={() => {
          void clearBusinessData()
            .then(() => {
              setMessage('Business data cleared. Settings were kept.');
              setClearOpen(false);
            })
            .catch(() => setMessage('Business data could not be cleared.'));
        }}
      />
    </div>
  );
}

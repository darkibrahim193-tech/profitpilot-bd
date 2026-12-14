import { notifyMeaningfulAction } from '../features/rating/ratingLogic';
import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save, Truck } from 'lucide-react';
import { calculateCourierScenario, type CourierInput } from '../calculations/courierAds';
import { formatMoney } from '../calculations/money';
import { courierSchema } from '../domain/schemas';
import { defaultSettings, type AppSettings } from '../domain/types';
import { getSettings, saveSettings } from '../services/settingsService';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Field, NumberInput } from '../components/forms/Field';

const defaultInput = (settings: AppSettings): CourierInput => ({
  zone: 'outside-dhaka',
  weightKg: 1,
  codAmountPerParcel: 1410,
  deliveredParcels: 10,
  returnedParcels: 1,
  insideDhakaCharge: settings.insideDhakaCharge,
  outsideDhakaCharge: settings.outsideDhakaCharge,
  extraKgCharge: settings.extraKgCharge,
  codPercent: settings.codPercent,
  codFixedCharge: settings.codFixedCharge,
  returnCharge: settings.returnCharge,
  chargeDeliveryOnReturns: true,
});

export function CourierCalculator() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [input, setInput] = useState<CourierInput>(() => defaultInput(defaultSettings));
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    void getSettings()
      .then((saved) => {
        if (!active) return;
        setSettings(saved);
        setInput((current) => ({
          ...current,
          insideDhakaCharge: saved.insideDhakaCharge,
          outsideDhakaCharge: saved.outsideDhakaCharge,
          extraKgCharge: saved.extraKgCharge,
          codPercent: saved.codPercent,
          codFixedCharge: saved.codFixedCharge,
          returnCharge: saved.returnCharge,
        }));
      })
      .catch(() => setMessage('Saved courier rates could not be loaded. Default rates are shown.'));
    return () => {
      active = false;
    };
  }, []);

  const validation = courierSchema.safeParse(input);
  const result = useMemo(() => calculateCourierScenario(input), [input]);
  const setNumber = (key: keyof CourierInput) => (value: number) =>
    setInput((current) => ({ ...current, [key]: value }));

  const saveRates = async () => {
    if (!validation.success) {
      setMessage(validation.error.issues[0]?.message ?? 'Courier rates are invalid.');
      return;
    }
    try {
      const saved = await saveSettings({
        ...settings,
        insideDhakaCharge: input.insideDhakaCharge,
        outsideDhakaCharge: input.outsideDhakaCharge,
        extraKgCharge: input.extraKgCharge,
        codPercent: input.codPercent,
        codFixedCharge: input.codFixedCharge,
        returnCharge: input.returnCharge,
      });
      setSettings(saved);
      setMessage('Courier rates saved on this device.');
      notifyMeaningfulAction('Courier Calculator', 'saved-courier-rates');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Courier rates could not be saved.');
    }
  };

  const numberFields: Array<[keyof CourierInput, string]> = [
    ['weightKg', 'Parcel weight (kg)'],
    ['codAmountPerParcel', 'COD amount per parcel (৳)'],
    ['deliveredParcels', 'Delivered parcels'],
    ['returnedParcels', 'Returned parcels'],
  ];
  const rateFields: Array<[keyof CourierInput, string]> = [
    ['insideDhakaCharge', 'Inside Dhaka charge (৳)'],
    ['outsideDhakaCharge', 'Outside Dhaka charge (৳)'],
    ['extraKgCharge', 'Extra charge per additional kg (৳)'],
    ['codPercent', 'COD fee (%)'],
    ['codFixedCharge', 'COD fixed charge (৳)'],
    ['returnCharge', 'Return charge (৳)'],
  ];

  return (
    <div className="page">
      <div className="grid items-start gap-5 xl:grid-cols-[1.05fr_.95fr]">
        <div className="grid gap-5">
          <Card>
            <CardHeader title="Parcel scenario" description="Calculate delivered and returned parcel costs together." />
            <div className="form-grid">
              <Field label="Delivery zone">
                <select
                  value={input.zone}
                  onChange={(event) => setInput({ ...input, zone: event.target.value as CourierInput['zone'] })}
                >
                  <option value="inside-dhaka">Inside Dhaka</option>
                  <option value="outside-dhaka">Outside Dhaka</option>
                </select>
              </Field>
              {numberFields.map(([key, label]) => (
                <Field key={key} label={label}>
                  <NumberInput value={Number(input[key])} onChange={setNumber(key)} />
                </Field>
              ))}
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-blue-600"
                  checked={input.chargeDeliveryOnReturns}
                  onChange={(event) => setInput({ ...input, chargeDeliveryOnReturns: event.target.checked })}
                />
                Courier also charges delivery cost on returned parcels
              </label>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Your courier rates"
              description="Enter the rates from your own courier agreement. No courier API or paid service is used."
              action={
                <Button variant="secondary" onClick={() => setInput(defaultInput(settings))}>
                  <RotateCcw size={16} /> Reset scenario
                </Button>
              }
            />
            <div className="form-grid">
              {rateFields.map(([key, label]) => (
                <Field key={key} label={label}>
                  <NumberInput value={Number(input[key])} onChange={setNumber(key)} />
                </Field>
              ))}
            </div>
            <div className="button-row">
              <Button onClick={() => void saveRates()} disabled={!validation.success}>
                <Save size={17} /> Save these rates
              </Button>
            </div>
            {!validation.success ? (
              <p className="notice mt-4" role="alert">{validation.error.issues[0]?.message}</p>
            ) : null}
            {message ? <p className="notice mt-4" role="status">{message}</p> : null}
          </Card>
        </div>

        <div className="grid gap-5">
          <section className="grid gap-4 sm:grid-cols-2">
            {[
              ['Total courier cost', formatMoney(result.totalCourierCost), 'Delivery, COD and returns'],
              ['Seller receives', formatMoney(result.sellerReceives), 'Collected COD minus courier cost'],
              ['Cost per delivered parcel', formatMoney(result.costPerDeliveredParcel), 'Including return cost'],
              ['Return rate', `${result.returnRatePercent.toFixed(1)}%`, 'Returned share of parcels'],
            ].map(([label, value, hint]) => (
              <article key={label} className="stat-card tone-blue">
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{hint}</small>
              </article>
            ))}
          </section>

          <Card>
            <CardHeader title="Cost breakdown" description="Every charge is shown separately." />
            <dl className="breakdown">
              <div><dt>Base delivery charge</dt><dd>{formatMoney(result.baseCharge)}</dd></div>
              <div><dt>Extra weight charge</dt><dd>{formatMoney(result.extraWeightCharge)}</dd></div>
              <div><dt>Delivery per parcel</dt><dd>{formatMoney(result.deliveryChargePerParcel)}</dd></div>
              <div><dt>Delivered parcel delivery cost</dt><dd>{formatMoney(result.deliveredDeliveryCost)}</dd></div>
              <div><dt>COD fee per delivered parcel</dt><dd>{formatMoney(result.codFeePerDeliveredParcel)}</dd></div>
              <div><dt>Total COD fees</dt><dd>{formatMoney(result.totalCodFees)}</dd></div>
              <div><dt>Return cost per parcel</dt><dd>{formatMoney(result.returnCostPerParcel)}</dd></div>
              <div><dt>Total return loss</dt><dd>{formatMoney(result.totalReturnCost)}</dd></div>
              <div><dt>Collected COD</dt><dd>{formatMoney(result.collectedCod)}</dd></div>
              <div className="total"><dt>Total courier cost</dt><dd>{formatMoney(result.totalCourierCost)}</dd></div>
            </dl>
            <p className="mt-5 flex gap-2 text-sm leading-6 text-slate-500">
              <Truck className="mt-0.5 shrink-0" size={17} aria-hidden="true" />
              Returned parcels do not add COD revenue. Their delivery and return charges are shown as return loss.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import {
  defaultSettings,
  type AdvertisingRecord,
  type AppSettings,
  type Expense,
  type Order,
  type Product,
} from '../domain/types';

export interface DashboardData {
  products: Product[];
  orders: Order[];
  expenses: Expense[];
  advertising: AdvertisingRecord[];
  settings: AppSettings;
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardData>({
    products: [],
    orders: [],
    expenses: [],
    advertising: [],
    settings: defaultSettings,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [products, orders, expenses, advertising, settings] = await Promise.all([
        db.products.toArray(),
        db.orders.toArray(),
        db.expenses.toArray(),
        db.advertisingRecords.toArray(),
        db.settings.get('main'),
      ]);
      setData({ products, orders, expenses, advertising, settings: settings ?? defaultSettings });
    } catch {
      setError('Your local business data could not be loaded. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}

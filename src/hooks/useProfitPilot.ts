import { useEffect, useMemo, useState } from 'react';
import type { AppData, DataActions } from '../types';
import { emptyData, loadData, sampleData, saveData } from '../services/storage';
import { uid } from '../utils/format';

export function useProfitPilot() {
  const [data, setData] = useState<AppData>(() => loadData());

  useEffect(() => {
    saveData(data);
  }, [data]);

  const actions = useMemo<DataActions>(
    () => ({
      addProduct: (product) =>
        setData((d) => ({ ...d, products: [{ ...product, id: uid() }, ...d.products] })),
      deleteProduct: (id) =>
        setData((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) })),
      adjustStock: (id, change) =>
        setData((d) => ({
          ...d,
          products: d.products.map((p) =>
            p.id === id ? { ...p, stock: Math.max(0, p.stock + change) } : p,
          ),
        })),
      addOrder: (order) =>
        setData((d) => ({ ...d, orders: [{ ...order, id: uid() }, ...d.orders] })),
      updateOrderStatus: (id, status) =>
        setData((d) => ({
          ...d,
          orders: d.orders.map((o) => (o.id === id ? { ...o, status } : o)),
        })),
      deleteOrder: (id) =>
        setData((d) => ({ ...d, orders: d.orders.filter((o) => o.id !== id) })),
      addExpense: (expense) =>
        setData((d) => ({ ...d, expenses: [{ ...expense, id: uid() }, ...d.expenses] })),
      deleteExpense: (id) =>
        setData((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) })),
      updateSettings: (settings) => setData((d) => ({ ...d, settings })),
      replaceData: (next) => setData(next),
      clearData: () => setData((d) => ({ ...emptyData(), settings: d.settings })),
      loadSampleData: () => setData(sampleData()),
    }),
    [],
  );

  return { data, actions };
}

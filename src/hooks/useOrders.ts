import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Order, Product } from '../domain/types';
import {
  deleteOrder,
  saveOrder,
  updateOrderStatus,
  type OrderInput,
} from '../services/orderService';

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [orderRecords, productRecords] = await Promise.all([
        db.orders.toArray(),
        db.products.toArray(),
      ]);
      setOrders(orderRecords.sort((a, b) => b.date.localeCompare(a.date)));
      setProducts(productRecords.sort((a, b) => a.name.localeCompare(b.name)));
      setError('');
    } catch {
      setError('Orders could not be loaded from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (input: OrderInput, editingId?: string) => {
      await saveOrder(input, db, editingId);
      await reload();
    },
    [reload],
  );

  const changeStatus = useCallback(
    async (id: string, status: Order['status']) => {
      await updateOrderStatus(id, status);
      await reload();
    },
    [reload],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteOrder(id);
      await reload();
    },
    [reload],
  );

  return { orders, products, loading, error, reload, save, changeStatus, remove };
}

import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import type { InventoryMovement, Product } from '../domain/types';
import {
  adjustStock,
  deleteProduct,
  saveProduct,
  type ProductInput,
} from '../services/inventoryService';

export function useInventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [productRecords, movementRecords] = await Promise.all([
        db.products.toArray(),
        db.inventoryMovements.toArray(),
      ]);
      setProducts(productRecords.sort((a, b) => a.name.localeCompare(b.name)));
      setMovements(
        movementRecords.sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`)),
      );
      setError('');
    } catch {
      setError('Inventory could not be loaded from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (input: ProductInput, editingId?: string) => {
      await saveProduct(input, db, editingId);
      await reload();
    },
    [reload],
  );

  const adjust = useCallback(
    async (
      productId: string,
      type: 'stock-in' | 'stock-out' | 'adjustment',
      quantity: number,
      note: string,
    ) => {
      await adjustStock(productId, type, quantity, note);
      await reload();
    },
    [reload],
  );

  const remove = useCallback(
    async (productId: string) => {
      await deleteProduct(productId);
      await reload();
    },
    [reload],
  );

  return { products, movements, loading, error, reload, save, adjust, remove };
}

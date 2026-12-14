import { db, type ProfitPilotDatabase } from '../db/database';
import type { InventoryMovement, Product } from '../domain/types';
import { productSchema } from '../domain/schemas';
import { uid } from '../utils/format';

export type ProductInput = Omit<Product, 'createdAt' | 'updatedAt'>;

export function generateProductId(): string {
  return `PRD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

const movement = (
  product: Product,
  type: InventoryMovement['type'],
  quantity: number,
  note: string,
): InventoryMovement => ({
  id: uid(),
  productId: product.id,
  productName: product.name,
  type,
  quantity,
  note,
  date: new Date().toISOString().slice(0, 10),
});

export async function saveProduct(
  input: ProductInput,
  database: ProfitPilotDatabase = db,
  editingId?: string,
): Promise<Product> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Product information is invalid.');
  }
  if (!input.id?.trim()) throw new Error('Product ID is required.');

  return database.transaction('rw', [database.products, database.inventoryMovements], async () => {
    const existing = editingId ? await database.products.get(editingId) : undefined;
    if (editingId && !existing) throw new Error('This product no longer exists.');
    if (!editingId || editingId !== input.id?.trim()) {
      const duplicate = await database.products.get(input.id?.trim());
      if (duplicate) throw new Error(`Product ID ${input.id?.trim()} already exists.`);
    }

    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id: input.id?.trim(),
      name: input.name.trim(),
      category: input.category.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    if (existing && existing.id !== product.id) {
      await database.products.delete(existing.id);
    }
    await database.products.put(product);

    const stockChange = product.currentStock - (existing?.currentStock ?? 0);
    if (stockChange !== 0) {
      await database.inventoryMovements.put(
        movement(
          product,
          existing ? 'adjustment' : 'stock-in',
          Math.abs(stockChange),
          existing
            ? `Stock adjusted from ${existing.currentStock} to ${product.currentStock}`
            : 'Opening stock',
        ),
      );
    }
    return product;
  });
}

export async function adjustStock(
  productId: string,
  type: 'stock-in' | 'stock-out' | 'adjustment',
  quantity: number,
  note: string,
  database: ProfitPilotDatabase = db,
): Promise<Product> {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error('Quantity must be a whole number greater than zero.');
  }
  return database.transaction('rw', [database.products, database.inventoryMovements], async () => {
    const product = await database.products.get(productId);
    if (!product) throw new Error('This product no longer exists.');
    const change = type === 'stock-out' ? -quantity : quantity;
    const nextStock = product.currentStock + change;
    if (nextStock < 0) {
      throw new Error(`Not enough stock for ${product.name}. Available: ${product.currentStock}.`);
    }
    const updated = { ...product, currentStock: nextStock, updatedAt: new Date().toISOString() };
    await database.products.put(updated);
    await database.inventoryMovements.put(
      movement(updated, type, quantity, note.trim() || (type === 'stock-in' ? 'Stock received' : 'Stock removed')),
    );
    return updated;
  });
}

export async function deleteProduct(
  productId: string,
  database: ProfitPilotDatabase = db,
): Promise<void> {
  // Historical order items keep their saved product name, prices and costs.
  // Movement history is also preserved for audit purposes.
  await database.products.delete(productId);
}

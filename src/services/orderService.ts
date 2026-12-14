import { db, type ProfitPilotDatabase } from '../db/database';
import type { InventoryMovement, Order, OrderItem } from '../domain/types';
import { orderSchema } from '../domain/schemas';
import { uid } from '../utils/format';

export type OrderInput = Omit<Order, 'createdAt' | 'updatedAt'>;

export function generateOrderId(now = new Date()): string {
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  return `PP-${date}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

const deliveredQuantities = (order?: Order | null) => {
  const map = new Map<string, { quantity: number; productName: string }>();
  if (!order || order.status !== 'delivered') return map;
  order.items.forEach((item) => {
    if (!item.productId) return;
    const current = map.get(item.productId);
    map.set(item.productId, {
      quantity:
        (current?.quantity ?? 0) +
        Math.max(
          0,
          Math.min(item.quantity, item.deliveredQuantity ?? item.quantity) -
            Math.min(item.deliveredQuantity ?? item.quantity, item.returnedQuantity ?? 0),
        ),
      productName: item.productName,
    });
  });
  return map;
};

async function applyStockDelta(
  database: ProfitPilotDatabase,
  previous: Order | null,
  next: Order | null,
) {
  const before = deliveredQuantities(previous);
  const after = deliveredQuantities(next);
  const productIds = new Set([...before.keys(), ...after.keys()]);

  for (const productId of productIds) {
    const change = (after.get(productId)?.quantity ?? 0) - (before.get(productId)?.quantity ?? 0);
    if (change === 0) continue;
    const product = await database.products.get(productId);
    if (!product) continue;
    const nextStock = product.currentStock - change;
    if (nextStock < 0) {
      throw new Error(
        `Not enough stock for ${product.name}. Available: ${product.currentStock}, required: ${change}.`,
      );
    }
    await database.products.update(productId, {
      currentStock: nextStock,
      updatedAt: new Date().toISOString(),
    });
    const movement: InventoryMovement = {
      id: uid(),
      productId,
      productName: product.name,
      type: change > 0 ? 'sale' : 'return',
      quantity: Math.abs(change),
      note: `Order ${next?.id ?? previous?.id ?? ''}`.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    await database.inventoryMovements.put(movement);
  }
}

function normalizeOrder(input: OrderInput, existing?: Order): Order {
  const now = new Date().toISOString();
  const items: OrderItem[] = input.items.map((item) => ({
    ...item,
    id: item.id || uid(),
    orderId: input.id.trim(),
    productName: item.productName.trim(),
  }));
  return {
    ...input,
    id: input.id.trim(),
    customerReference: input.customerReference.trim(),
    items,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export async function saveOrder(
  input: OrderInput,
  database: ProfitPilotDatabase = db,
  editingId?: string,
): Promise<Order> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Order information is invalid.');
  }

  return database.transaction(
    'rw',
    [database.orders, database.orderItems, database.products, database.inventoryMovements],
    async () => {
      const existing = editingId ? await database.orders.get(editingId) : undefined;
      if (editingId && !existing) throw new Error('This order no longer exists.');
      if (!editingId || editingId !== input.id.trim()) {
        const duplicate = await database.orders.get(input.id.trim());
        if (duplicate) throw new Error(`Order ID ${input.id.trim()} already exists.`);
      }

      const order = normalizeOrder(input, existing);
      await applyStockDelta(database, existing ?? null, order);
      if (existing && existing.id !== order.id) {
        await database.orders.delete(existing.id);
        await database.orderItems.where('orderId').equals(existing.id).delete();
      }
      await database.orders.put(order);
      await database.orderItems.where('orderId').equals(order.id).delete();
      await database.orderItems.bulkPut(order.items);
      return order;
    },
  );
}

export async function updateOrderStatus(
  id: string,
  status: Order['status'],
  database: ProfitPilotDatabase = db,
): Promise<Order> {
  return database.transaction(
    'rw',
    [database.orders, database.orderItems, database.products, database.inventoryMovements],
    async () => {
      const existing = await database.orders.get(id);
      if (!existing) throw new Error('This order no longer exists.');
      const next = { ...existing, status, updatedAt: new Date().toISOString() };
      await applyStockDelta(database, existing, next);
      await database.orders.put(next);
      return next;
    },
  );
}

export async function deleteOrder(
  id: string,
  database: ProfitPilotDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [database.orders, database.orderItems, database.products, database.inventoryMovements],
    async () => {
      const existing = await database.orders.get(id);
      if (!existing) return;
      await applyStockDelta(database, existing, null);
      await database.orderItems.where('orderId').equals(id).delete();
      await database.orders.delete(id);
    },
  );
}

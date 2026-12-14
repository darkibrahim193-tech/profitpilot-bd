import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import type { OrderInput } from '../../src/services/orderService';
import { deleteOrder, saveOrder, updateOrderStatus } from '../../src/services/orderService';

describe('Phase 05 order management', () => {
  let database: ProfitPilotDatabase;

  const input = (overrides: Partial<OrderInput> = {}): OrderInput => ({
    id: 'PP-TEST-001',
    date: '2026-12-14',
    customerReference: 'Customer A',
    items: [
      {
        id: 'item-1',
        orderId: 'PP-TEST-001',
        productId: 'product-1',
        productName: 'Wireless Earbuds',
        quantity: 2,
        sellingPrice: 1290,
        purchaseCost: 650,
      },
    ],
    deliveryCost: 120,
    codFee: 25,
    advertisingCost: 100,
    otherCost: 0,
    status: 'delivered',
    ...overrides,
  });

  beforeEach(async () => {
    database = new ProfitPilotDatabase(`profitpilot-orders-${Date.now()}-${Math.random()}`);
    await database.open();
    await database.products.put({
      id: 'product-1',
      name: 'Wireless Earbuds',
      category: 'Electronics',
      purchasePrice: 650,
      sellingPrice: 1290,
      currentStock: 10,
      minimumStock: 2,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
  });

  afterEach(async () => {
    database.close();
    await database.delete();
  });

  it('creates a delivered order, stores items and reduces stock', async () => {
    await saveOrder(input(), database);
    expect(await database.orders.count()).toBe(1);
    expect(await database.orderItems.count()).toBe(1);
    expect((await database.products.get('product-1'))?.currentStock).toBe(8);
    expect(await database.inventoryMovements.count()).toBe(1);
  });

  it('prevents duplicate order IDs', async () => {
    await saveOrder(input({ status: 'pending' }), database);
    await expect(saveOrder(input({ status: 'pending' }), database)).rejects.toThrow('already exists');
  });

  it('restores stock when a delivered order is returned or deleted', async () => {
    await saveOrder(input(), database);
    await updateOrderStatus('PP-TEST-001', 'returned', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);

    await updateOrderStatus('PP-TEST-001', 'delivered', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(8);
    await deleteOrder('PP-TEST-001', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);
    expect(await database.orders.count()).toBe(0);
  });

  it('rejects delivered quantities above available stock', async () => {
    const tooMany = input();
    tooMany.items[0].quantity = 11;
    await expect(saveOrder(tooMany, database)).rejects.toThrow('Not enough stock');
    expect(await database.orders.count()).toBe(0);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);
  });

  it('preserves historical item prices when editing other fields', async () => {
    await saveOrder(input({ status: 'pending' }), database);
    await database.products.update('product-1', { sellingPrice: 1490, purchasePrice: 700 });
    const saved = await database.orders.get('PP-TEST-001');
    await saveOrder({ ...saved!, customerReference: 'Updated customer' }, database, saved!.id);
    const updated = await database.orders.get('PP-TEST-001');
    expect(updated?.items[0].sellingPrice).toBe(1290);
    expect(updated?.items[0].purchaseCost).toBe(650);
  });
});

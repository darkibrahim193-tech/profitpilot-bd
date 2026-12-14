import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import { deleteExpense, saveExpense } from '../../src/services/expenseService';
import { buildAnalytics } from '../../src/features/analytics/analyticsLogic';
import type { Order } from '../../src/domain/types';

describe('Phase 08 expense management', () => {
  let database: ProfitPilotDatabase;
  beforeEach(async () => {
    database = new ProfitPilotDatabase(`profitpilot-expenses-${Date.now()}-${Math.random()}`);
    await database.open();
  });
  afterEach(async () => {
    database.close();
    await database.delete();
  });

  it('creates, edits and deletes an expense', async () => {
    const created = await saveExpense(
      { date: '2026-12-14', category: 'Packaging', amount: 500, note: 'Boxes' },
      database,
    );
    const edited = await saveExpense(
      { date: '2026-12-14', category: 'Packaging', amount: 650, note: 'Boxes and tape' },
      database,
      created.id,
    );
    expect(edited.id).toBe(created.id);
    expect((await database.expenses.get(created.id))?.amount).toBe(650);
    await deleteExpense(created.id, database);
    expect(await database.expenses.count()).toBe(0);
  });

  it('rejects zero and negative expense amounts', async () => {
    await expect(
      saveExpense({ date: '2026-12-14', category: 'Other', amount: 0, note: '' }, database),
    ).rejects.toThrow('greater than zero');
    await expect(
      saveExpense({ date: '2026-12-14', category: 'Other', amount: -10, note: '' }, database),
    ).rejects.toThrow();
  });
});

describe('Phase 08 analytics', () => {
  const delivered: Order = {
    id: 'PP-1',
    date: '2026-12-10',
    customerReference: 'Customer',
    items: [
      {
        id: 'item-1',
        orderId: 'PP-1',
        productName: 'Earbuds',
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
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  };
  const returned: Order = {
    ...delivered,
    id: 'PP-2',
    date: '2026-12-11',
    status: 'returned',
    items: [{ ...delivered.items[0], id: 'item-2', orderId: 'PP-2', quantity: 1 }],
  };

  it('calculates analytics only from supplied real records', () => {
    const result = buildAnalytics(
      [delivered, returned],
      [
        {
          id: 'expense-1',
          date: '2026-12-12',
          category: 'Packaging',
          amount: 200,
          note: '',
          createdAt: '',
          updatedAt: '',
        },
      ],
      [
        {
          id: 'product-1',
          name: 'Earbuds',
          category: 'Electronics',
          purchasePrice: 650,
          sellingPrice: 1290,
          currentStock: 2,
          minimumStock: 5,
          createdAt: '',
          updatedAt: '',
        },
      ],
      [
        {
          id: 'ad-1',
          date: '2026-12-10',
          campaignName: 'Campaign',
          adSpend: 500,
          attributedRevenue: 2580,
          orders: 3,
          deliveredOrders: 2,
          clicks: 100,
          impressions: 1000,
        },
      ],
    );
    expect(result.revenue).toBe(2580);
    expect(result.expenseTotal).toBe(200);
    expect(result.profit).toBe(90);
    expect(result.returnRate).toBe(50);
    expect(result.returnLoss).toBe(245);
    expect(result.roas).toBe(5.16);
    expect(result.topProducts[0].grossProfit).toBe(1280);
    expect(result.lowStockProducts).toHaveLength(1);
    expect(result.monthly[0].profit).toBe(90);
  });

  it('applies the selected date range', () => {
    const result = buildAnalytics([delivered, returned], [], [], [], {
      start: '2026-12-11',
      end: '2026-12-31',
    });
    expect(result.totalOrders).toBe(1);
    expect(result.revenue).toBe(0);
    expect(result.returnedOrders).toBe(1);
  });

  it('returns safe zero analytics for an empty business', () => {
    const result = buildAnalytics([], [], [], []);
    expect(result.revenue).toBe(0);
    expect(result.profit).toBe(0);
    expect(result.margin).toBe(0);
    expect(result.monthly).toEqual([]);
  });
});

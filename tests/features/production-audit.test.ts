import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import { buildAnalytics } from '../../src/features/analytics/analyticsLogic';
import { dashboardSummary, periodSummaries, trendData } from '../../src/features/finance/dashboardLogic';
import { orderNetProfit, orderRevenue } from '../../src/calculations/finance';
import { saveOrder, updateOrderStatus, type OrderInput } from '../../src/services/orderService';
import { createBackup, parseBackup } from '../../src/services/backupService';
import { toCsv } from '../../src/services/reportService';
import { orderSchema } from '../../src/domain/schemas';
import type { AdvertisingRecord, Expense, Order } from '../../src/domain/types';

const order = (overrides: Partial<Order> = {}): Order => ({
  id: 'PP-AUDIT-1',
  date: '2026-12-10',
  customerReference: 'Customer',
  items: [{
    id: 'item-1', orderId: 'PP-AUDIT-1', productId: 'product-1', productName: 'Earbuds',
    quantity: 3, deliveredQuantity: 2, returnedQuantity: 1, sellingPrice: 1000, purchaseCost: 600,
  }],
  deliveryCost: 100, codFee: 10, advertisingCost: 50, otherCost: 0,
  status: 'delivered', createdAt: '', updatedAt: '', ...overrides,
});
const expense: Expense = {
  id: 'expense-1', date: '2026-12-11', category: 'Packaging', amount: 200,
  note: '', createdAt: '', updatedAt: '',
};
const campaign = (includeInNetProfit?: boolean): AdvertisingRecord => ({
  id: 'ad-1', date: '2026-12-12', campaignName: 'Campaign', adSpend: 300,
  attributedRevenue: 1000, orders: 3, deliveredOrders: 1, clicks: 100,
  impressions: 1000, includeInNetProfit,
});

describe('production audit accounting', () => {
  it('uses net delivered quantity for partial delivery and partial return', () => {
    expect(orderRevenue(order())).toBe(1000);
    expect(orderNetProfit(order())).toBe(240);
  });

  it('deducts included campaign spend exactly once in analytics, dashboard, trend and periods', () => {
    const analytics = buildAnalytics([order()], [expense], [], [campaign(true)]);
    expect(analytics.profit).toBe(-260);
    expect(analytics.includedAdSpend).toBe(300);
    expect(analytics.monthly[0].profit).toBe(-260);
    expect(dashboardSummary([order()], [expense], [campaign(true)]).netProfit).toBe(-260);
    expect(trendData([order()], [expense], 'month', [campaign(true)])[0].profit).toBe(-260);
    expect(periodSummaries([order()], [expense], 'month', [campaign(true)])[0].netProfit).toBe(-260);
  });

  it('does not double-count campaign spend already recorded elsewhere', () => {
    const analytics = buildAnalytics([order()], [expense], [], [campaign(false)]);
    expect(analytics.profit).toBe(40);
    expect(analytics.includedAdSpend).toBe(0);
    expect(analytics.excludedAdSpend).toBe(300);
    expect(analytics.roas).toBeCloseTo(3.33, 2);
  });

  it('treats legacy campaign records without the switch as included once', () => {
    expect(buildAnalytics([order()], [expense], [], [campaign(undefined)]).profit).toBe(-260);
  });

  it('applies date filters to campaign spend', () => {
    const analytics = buildAnalytics([order()], [expense], [], [campaign(true)], {
      start: '2026-12-01', end: '2026-12-11',
    });
    expect(analytics.includedAdSpend).toBe(0);
    expect(analytics.profit).toBe(40);
  });

  it('rejects invalid partial quantities and dates', () => {
    const invalid = order();
    invalid.items[0].returnedQuantity = 3;
    expect(orderSchema.safeParse(invalid).success).toBe(false);
    expect(orderSchema.safeParse({ ...order(), date: '14/12/2026' }).success).toBe(false);
  });

  it('escapes CSV commas, quotes, Bengali text and spreadsheet formulas', () => {
    const csv = toCsv([{ Name: 'ঢাকা, "Shop"', Note: '=SUM(A1:A2)', Amount: 100 }]);
    expect(csv).toContain('"ঢাকা, ""Shop"""');
    expect(csv).toContain("'=SUM(A1:A2)");
  });
});

describe('production audit inventory reconciliation', () => {
  let database: ProfitPilotDatabase;
  const input = (overrides: Partial<OrderInput> = {}): OrderInput => ({
    id: 'PP-STOCK-1', date: '2026-12-14', customerReference: 'Customer',
    items: [{
      id: 'item-1', orderId: 'PP-STOCK-1', productId: 'product-1', productName: 'Earbuds',
      quantity: 5, deliveredQuantity: 3, returnedQuantity: 1, sellingPrice: 1000, purchaseCost: 600,
    }],
    deliveryCost: 0, codFee: 0, advertisingCost: 0, otherCost: 0,
    status: 'pending', ...overrides,
  });

  beforeEach(async () => {
    database = new ProfitPilotDatabase(`profitpilot-audit-${Date.now()}-${Math.random()}`);
    await database.open();
    await database.products.put({
      id: 'product-1', name: 'Earbuds', category: 'Electronics', purchasePrice: 600,
      sellingPrice: 1000, currentStock: 10, minimumStock: 2, createdAt: '', updatedAt: '',
    });
  });
  afterEach(async () => { database.close(); await database.delete(); });

  it('reconciles partial delivery, edits, repeated status changes and return', async () => {
    await saveOrder(input(), database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);
    await updateOrderStatus('PP-STOCK-1', 'delivered', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(8);
    await updateOrderStatus('PP-STOCK-1', 'delivered', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(8);

    const saved = await database.orders.get('PP-STOCK-1');
    const edited = { ...saved!, items: [{ ...saved!.items[0], deliveredQuantity: 5, returnedQuantity: 2 }] };
    await saveOrder(edited, database, saved!.id);
    expect((await database.products.get('product-1'))?.currentStock).toBe(7);

    await updateOrderStatus('PP-STOCK-1', 'returned', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);
    await updateOrderStatus('PP-STOCK-1', 'cancelled', database);
    expect((await database.products.get('product-1'))?.currentStock).toBe(10);
  });

  it('backup includes app/schema metadata and preserves accounting switches', async () => {
    await database.advertisingRecords.put(campaign(false));
    const backup = await createBackup(database);
    expect(backup.appVersion).toBe('4.5.0');
    expect(backup.schemaVersion).toBe(1);
    expect(parseBackup(JSON.stringify(backup)).data.advertisingRecords[0].includeInNetProfit).toBe(false);
  });
});

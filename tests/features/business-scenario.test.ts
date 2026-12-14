import { afterEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import { saveProduct } from '../../src/services/inventoryService';
import { saveOrder } from '../../src/services/orderService';
import { saveExpense } from '../../src/services/expenseService';
import { buildAnalytics } from '../../src/features/analytics/analyticsLogic';
import { createBackup, restoreBackup } from '../../src/services/backupService';
import { loadReportData, reportRows, toCsv } from '../../src/services/reportService';

describe('isolated end-to-end business scenario', () => {
  const databases: ProfitPilotDatabase[] = [];
  const makeDb = async () => {
    const database = new ProfitPilotDatabase(`profitpilot-scenario-${Date.now()}-${Math.random()}`);
    databases.push(database);
    await database.open();
    return database;
  };
  afterEach(async () => {
    for (const database of databases.splice(0)) {
      database.close();
      await database.delete();
    }
  });

  it('keeps dashboard, analytics, reports, stock and backup totals consistent', async () => {
    const database = await makeDb();
    const earbuds = await saveProduct({
      id: 'product-earbuds', name: 'Earbuds', category: 'Electronics', purchasePrice: 600, sellingPrice: 1000,
      currentStock: 10, minimumStock: 2,
    }, database);
    const caseProduct = await saveProduct({
      id: 'product-case', name: 'Case', category: 'Accessories', purchasePrice: 100, sellingPrice: 250,
      currentStock: 20, minimumStock: 3,
    }, database);

    await saveOrder({
      id: 'PP-SCENARIO-1', date: '2026-12-10', customerReference: 'Customer A',
      items: [
        { id: 'i1', orderId: 'PP-SCENARIO-1', productId: earbuds.id, productName: 'Earbuds', quantity: 2, sellingPrice: 1000, purchaseCost: 600 },
        { id: 'i2', orderId: 'PP-SCENARIO-1', productId: caseProduct.id, productName: 'Case', quantity: 1, sellingPrice: 250, purchaseCost: 100 },
      ],
      deliveryCost: 120, codFee: 20, advertisingCost: 0, otherCost: 10, status: 'delivered',
    }, database);
    await saveOrder({
      id: 'PP-SCENARIO-2', date: '2026-12-11', customerReference: 'Customer B',
      items: [{ id: 'i3', orderId: 'PP-SCENARIO-2', productId: earbuds.id, productName: 'Earbuds', quantity: 1, sellingPrice: 1000, purchaseCost: 600 }],
      deliveryCost: 120, codFee: 0, advertisingCost: 0, otherCost: 0, status: 'returned',
    }, database);
    await saveExpense({ date: '2026-12-12', category: 'Packaging', amount: 200, note: 'Boxes' }, database);
    await database.advertisingRecords.put({
      id: 'ad-scenario', date: '2026-12-12', campaignName: 'December campaign',
      adSpend: 300, attributedRevenue: 2250, orders: 2, deliveredOrders: 1,
      clicks: 100, impressions: 1000, includeInNetProfit: true,
    });

    const [products, orders, expenses, ads] = await Promise.all([
      database.products.toArray(), database.orders.toArray(),
      database.expenses.toArray(), database.advertisingRecords.toArray(),
    ]);
    const analytics = buildAnalytics(orders, expenses, products, ads);
    // Revenue 2250 - product cost 1300 - order costs 270 - expenses 200 - ads 300.
    expect(analytics.revenue).toBe(2250);
    expect(analytics.profit).toBe(180);
    expect(analytics.roas).toBe(7.5);
    expect(products.find((product) => product.id === earbuds.id)?.currentStock).toBe(8);
    expect(products.find((product) => product.id === caseProduct.id)?.currentStock).toBe(19);

    const reportData = await loadReportData(database);
    const rows = reportRows(reportData, {});
    expect(rows.summary).toContainEqual({ Metric: 'Net profit', Value: 180 });
    expect(toCsv(rows.orders)).toContain('PP-SCENARIO-1');

    const backup = await createBackup(database);
    const restoredDatabase = await makeDb();
    await restoreBackup(backup, restoredDatabase);
    expect(await restoredDatabase.orders.count()).toBe(2);
    expect(await restoredDatabase.products.count()).toBe(2);
    expect(await restoredDatabase.expenses.count()).toBe(1);
    expect(await restoredDatabase.advertisingRecords.count()).toBe(1);
    expect((await restoredDatabase.products.get(earbuds.id))?.currentStock).toBe(8);
  });
});

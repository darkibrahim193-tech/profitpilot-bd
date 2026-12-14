import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import { defaultSettings } from '../../src/domain/types';
import {
  clearBusinessData,
  createBackup,
  parseBackup,
  restoreBackup,
} from '../../src/services/backupService';
import { reportRows } from '../../src/services/reportService';
import { getSettings, saveSettings } from '../../src/services/settingsService';

describe('Phase 09 backup, reports and settings', () => {
  let database: ProfitPilotDatabase;

  beforeEach(async () => {
    database = new ProfitPilotDatabase(`profitpilot-phase09-${Date.now()}-${Math.random()}`);
    await database.open();
    await database.products.put({
      id: 'PRD-1',
      name: 'Earbuds',
      category: 'Electronics',
      purchasePrice: 650,
      sellingPrice: 1290,
      currentStock: 8,
      minimumStock: 2,
      createdAt: '',
      updatedAt: '',
    });
    await database.orders.put({
      id: 'PP-1',
      date: '2026-12-10',
      customerReference: 'Customer',
      items: [
        {
          id: 'item-1',
          orderId: 'PP-1',
          productId: 'PRD-1',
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
      createdAt: '',
      updatedAt: '',
    });
    await database.orderItems.put({
      id: 'item-1',
      orderId: 'PP-1',
      productId: 'PRD-1',
      productName: 'Earbuds',
      quantity: 2,
      sellingPrice: 1290,
      purchaseCost: 650,
    });
    await database.expenses.put({
      id: 'expense-1',
      date: '2026-12-11',
      category: 'Packaging',
      amount: 200,
      note: 'Boxes',
      createdAt: '',
      updatedAt: '',
    });
  });

  afterEach(async () => {
    database.close();
    await database.delete();
  });

  it('creates, validates and restores a complete backup', async () => {
    const backup = await createBackup(database);
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.data.products).toHaveLength(1);
    expect(parsed.data.orders).toHaveLength(1);

    await clearBusinessData(database);
    expect(await database.products.count()).toBe(0);
    await restoreBackup(parsed, database);
    expect(await database.products.count()).toBe(1);
    expect(await database.orders.count()).toBe(1);
    expect(await database.expenses.count()).toBe(1);
  });

  it('rejects invalid, duplicate and orphan backup records', async () => {
    expect(() => parseBackup('{"hello":"world"}')).toThrow('not a valid');
    const backup = await createBackup(database);
    backup.data.products.push({ ...backup.data.products[0] });
    expect(() => parseBackup(JSON.stringify(backup))).toThrow('duplicate');

    const orphan = await createBackup(database);
    orphan.data.orderItems[0].orderId = 'missing-order';
    expect(() => parseBackup(JSON.stringify(orphan))).toThrow('without its order');
  });

  it('saves and reloads business and courier settings', async () => {
    await saveSettings(
      { ...defaultSettings, businessName: 'Dark Shop', outsideDhakaCharge: 130 },
      database,
    );
    const saved = await getSettings(database);
    expect(saved.businessName).toBe('Dark Shop');
    expect(saved.outsideDhakaCharge).toBe(130);
  });

  it('builds monthly, product and expense report rows', async () => {
    const [products, orders, expenses] = await Promise.all([
      database.products.toArray(),
      database.orders.toArray(),
      database.expenses.toArray(),
    ]);
    const rows = reportRows(
      { products, orders, expenses, advertising: [] },
      { start: '2026-12-01', end: '2026-12-31' },
    );
    expect(rows.analytics.revenue).toBe(2580);
    expect(rows.analytics.profit).toBe(835);
    expect(rows.monthly[0].Month).toBe('2026-12');
    expect(rows.productPerformance[0].Product).toBe('Earbuds');
    expect(rows.expenseCategories[0].Category).toBe('Packaging');
    expect(rows.orders[0]['Order profit']).toBe(1035);
  });
});

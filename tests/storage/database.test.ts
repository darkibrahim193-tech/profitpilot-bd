import { afterEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import { defaultSettings } from '../../src/domain/types';
import { productSchema } from '../../src/domain/schemas';

describe('Phase 01 foundation', () => {
  let database: ProfitPilotDatabase | undefined;

  afterEach(async () => {
    database?.close();
    if (database) await database.delete();
  });

  it('creates every required IndexedDB table and persists settings', async () => {
    database = new ProfitPilotDatabase(`profitpilot-test-${Date.now()}`);
    await database.open();

    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'advertisingRecords',
      'expenses',
      'inventoryMovements',
      'orderItems',
      'orders',
      'products',
      'settings',
    ]);

    await database.settings.put(defaultSettings);
    const saved = await database.settings.get('main');
    expect(saved?.currency).toBe('BDT');
    expect(saved?.expenseCategories).toContain('Advertising');
  });

  it('rejects invalid product input through Zod', () => {
    const result = productSchema.safeParse({
      name: '',
      category: 'General',
      purchasePrice: -1,
      sellingPrice: 100,
      currentStock: -2,
      minimumStock: 5,
    });
    expect(result.success).toBe(false);
  });
});

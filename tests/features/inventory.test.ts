import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProfitPilotDatabase } from '../../src/db/database';
import {
  adjustStock,
  deleteProduct,
  saveProduct,
  type ProductInput,
} from '../../src/services/inventoryService';

describe('Phase 06 inventory management', () => {
  let database: ProfitPilotDatabase;
  const input = (overrides: Partial<ProductInput> = {}): ProductInput => ({
    id: 'PRD-001',
    name: 'Wireless Earbuds',
    category: 'Electronics',
    purchasePrice: 650,
    sellingPrice: 1290,
    currentStock: 10,
    minimumStock: 3,
    ...overrides,
  });

  beforeEach(async () => {
    database = new ProfitPilotDatabase(`profitpilot-inventory-${Date.now()}-${Math.random()}`);
    await database.open();
  });

  afterEach(async () => {
    database.close();
    await database.delete();
  });

  it('creates a product and records opening stock', async () => {
    await saveProduct(input(), database);
    expect((await database.products.get('PRD-001'))?.currentStock).toBe(10);
    const movements = await database.inventoryMovements.toArray();
    expect(movements).toHaveLength(1);
    expect(movements[0].type).toBe('stock-in');
  });

  it('prevents duplicate product IDs and negative stock', async () => {
    await saveProduct(input(), database);
    await expect(saveProduct(input(), database)).rejects.toThrow('already exists');
    await expect(
      saveProduct(input({ id: 'PRD-002', currentStock: -1 }), database),
    ).rejects.toThrow();
  });

  it('records stock in, stock out and edit adjustments', async () => {
    await saveProduct(input(), database);
    await adjustStock('PRD-001', 'stock-in', 5, 'New purchase', database);
    await adjustStock('PRD-001', 'stock-out', 3, 'Damaged units', database);
    expect((await database.products.get('PRD-001'))?.currentStock).toBe(12);

    const saved = await database.products.get('PRD-001');
    await saveProduct({ ...saved!, currentStock: 9 }, database, saved!.id);
    expect((await database.products.get('PRD-001'))?.currentStock).toBe(9);
    expect(await database.inventoryMovements.count()).toBe(4);
  });

  it('prevents stock out above available stock', async () => {
    await saveProduct(input({ currentStock: 2 }), database);
    await expect(adjustStock('PRD-001', 'stock-out', 3, '', database)).rejects.toThrow(
      'Not enough stock',
    );
    expect((await database.products.get('PRD-001'))?.currentStock).toBe(2);
  });

  it('deletes the product while preserving movement history', async () => {
    await saveProduct(input(), database);
    await deleteProduct('PRD-001', database);
    expect(await database.products.count()).toBe(0);
    expect(await database.inventoryMovements.count()).toBe(1);
  });
});

import { z } from 'zod';
import { db, type ProfitPilotDatabase } from '../db/database';
import { APP_VERSION } from '../version';
import { defaultSettings, type AppSettings } from '../domain/types';

const money = z.number().finite().min(0);
const count = z.number().int().min(0);

const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  purchasePrice: money,
  sellingPrice: money,
  currentStock: count,
  minimumStock: count,
  createdAt: z.string(),
  updatedAt: z.string(),
});
const orderItemSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  productId: z.string().optional(),
  productName: z.string().min(1),
  quantity: z.number().int().min(1),
  deliveredQuantity: z.number().int().min(0).optional(),
  returnedQuantity: z.number().int().min(0).optional(),
  sellingPrice: money,
  purchaseCost: money,
});
const orderSchema = z.object({
  id: z.string().min(1),
  date: z.string().min(1),
  customerReference: z.string(),
  items: z.array(orderItemSchema).min(1),
  deliveryCost: money,
  codFee: money,
  advertisingCost: money,
  otherCost: money,
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned']),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const movementSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string().min(1),
  type: z.enum(['stock-in', 'stock-out', 'sale', 'return', 'adjustment']),
  quantity: count,
  note: z.string(),
  date: z.string().min(1),
});
const expenseSchema = z.object({
  id: z.string().min(1),
  date: z.string().min(1),
  category: z.string().min(1),
  amount: z.number().finite().positive(),
  note: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const advertisingSchema = z.object({
  id: z.string().min(1),
  date: z.string().min(1),
  campaignName: z.string().min(1),
  adSpend: money,
  attributedRevenue: money,
  orders: count,
  deliveredOrders: count,
  clicks: count,
  impressions: count,
  includeInNetProfit: z.boolean().optional(),
});
const settingsSchema = z.object({
  id: z.literal('main'),
  businessName: z.string().min(1),
  ownerName: z.string(),
  logoDataUrl: z.string(),
  currency: z.string().min(1),
  currencySymbol: z.string().min(1),
  dateFormat: z.enum(['DD MMM YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY']),
  insideDhakaCharge: money,
  outsideDhakaCharge: money,
  extraKgCharge: money,
  codPercent: z.number().finite().min(0).max(100),
  codFixedCharge: money,
  returnCharge: money,
  expenseCategories: z.array(z.string().min(1)).min(1),
});

export const backupSchema = z.object({
  app: z.literal('ProfitPilot BD'),
  backupVersion: z.literal(2),
  appVersion: z.string().optional(),
  schemaVersion: z.number().int().positive().optional(),
  exportedAt: z.string(),
  data: z.object({
    products: z.array(productSchema),
    orders: z.array(orderSchema),
    orderItems: z.array(orderItemSchema),
    inventoryMovements: z.array(movementSchema),
    expenses: z.array(expenseSchema),
    advertisingRecords: z.array(advertisingSchema),
    settings: z.array(settingsSchema),
  }),
});

export type ProfitPilotBackup = z.infer<typeof backupSchema>;

function assertUniqueIds(name: string, records: Array<{ id: string }>) {
  const ids = new Set<string>();
  records.forEach((record) => {
    if (ids.has(record.id)) throw new Error(`Backup contains duplicate ${name} ID: ${record.id}`);
    ids.add(record.id);
  });
}

export function parseBackup(text: string): ProfitPilotBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const result = backupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('This file is not a valid ProfitPilot BD backup.');
  }
  const { data } = result.data;
  assertUniqueIds('product', data.products);
  assertUniqueIds('order', data.orders);
  assertUniqueIds('order item', data.orderItems);
  assertUniqueIds('inventory movement', data.inventoryMovements);
  assertUniqueIds('expense', data.expenses);
  assertUniqueIds('advertising record', data.advertisingRecords);
  const orderIds = new Set(data.orders.map((order) => order.id));
  if (data.orderItems.some((item) => !orderIds.has(item.orderId))) {
    throw new Error('Backup contains an order item without its order.');
  }
  return result.data;
}

export async function createBackup(
  database: ProfitPilotDatabase = db,
): Promise<ProfitPilotBackup> {
  const [products, orders, orderItems, inventoryMovements, expenses, advertisingRecords, settings] =
    await Promise.all([
      database.products.toArray(),
      database.orders.toArray(),
      database.orderItems.toArray(),
      database.inventoryMovements.toArray(),
      database.expenses.toArray(),
      database.advertisingRecords.toArray(),
      database.settings.toArray(),
    ]);
  return {
    app: 'ProfitPilot BD',
    backupVersion: 2,
    appVersion: APP_VERSION,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      products,
      orders,
      orderItems,
      inventoryMovements,
      expenses,
      advertisingRecords,
      settings: settings.length ? settings : [defaultSettings],
    },
  };
}

export async function restoreBackup(
  backup: ProfitPilotBackup,
  database: ProfitPilotDatabase = db,
): Promise<void> {
  const validated = parseBackup(JSON.stringify(backup));
  const { data } = validated;
  await database.transaction(
    'rw',
    [
      database.products,
      database.orders,
      database.orderItems,
      database.inventoryMovements,
      database.expenses,
      database.advertisingRecords,
      database.settings,
    ],
    async () => {
      await Promise.all([
        database.products.clear(),
        database.orders.clear(),
        database.orderItems.clear(),
        database.inventoryMovements.clear(),
        database.expenses.clear(),
        database.advertisingRecords.clear(),
        database.settings.clear(),
      ]);
      await database.products.bulkPut(data.products);
      await database.orders.bulkPut(data.orders);
      await database.orderItems.bulkPut(data.orderItems);
      await database.inventoryMovements.bulkPut(data.inventoryMovements);
      await database.expenses.bulkPut(data.expenses);
      await database.advertisingRecords.bulkPut(data.advertisingRecords);
      await database.settings.bulkPut(data.settings as AppSettings[]);
    },
  );
}

export async function clearBusinessData(
  database: ProfitPilotDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.products,
      database.orders,
      database.orderItems,
      database.inventoryMovements,
      database.expenses,
      database.advertisingRecords,
    ],
    async () => {
      await Promise.all([
        database.products.clear(),
        database.orders.clear(),
        database.orderItems.clear(),
        database.inventoryMovements.clear(),
        database.expenses.clear(),
        database.advertisingRecords.clear(),
      ]);
    },
  );
}

import Dexie, { type Table } from 'dexie';
import type {
  AdvertisingRecord,
  AppSettings,
  Expense,
  InventoryMovement,
  Order,
  OrderItem,
  Product,
} from '../domain/types';

export class ProfitPilotDatabase extends Dexie {
  products!: Table<Product, string>;
  orders!: Table<Order, string>;
  orderItems!: Table<OrderItem, string>;
  inventoryMovements!: Table<InventoryMovement, string>;
  expenses!: Table<Expense, string>;
  advertisingRecords!: Table<AdvertisingRecord, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = 'profitpilot-bd') {
    super(name);

    // Schema version 1. Future schema changes must add a new version()
    // block with an upgrade path instead of changing this definition.
    this.version(1).stores({
      products: 'id, name, category, createdAt',
      orders: 'id, date, status, customerReference, createdAt',
      orderItems: 'id, orderId, productId',
      inventoryMovements: 'id, productId, date, type',
      expenses: 'id, date, category',
      advertisingRecords: 'id, date, campaignName',
      settings: 'id',
    });
  }
}

export const db = new ProfitPilotDatabase();

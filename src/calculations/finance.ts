import type { AdvertisingRecord, Expense, Order, Product } from '../domain/types';
import { addMoney, fromMinor, safeDivide, subtractMoney, toMinor } from './money';

export interface FinancialOrderItem {
  quantity: number;
  deliveredQuantity?: number;
  returnedQuantity?: number;
  sellingPrice: number;
  purchaseCost: number;
}

export interface FinancialOrder {
  status: Order['status'];
  items: FinancialOrderItem[];
  deliveryCost: number;
  codFee: number;
  advertisingCost: number;
  otherCost: number;
}

export const netDeliveredQuantity = (item: FinancialOrderItem) => {
  const delivered = Math.max(0, Math.min(item.quantity, item.deliveredQuantity ?? item.quantity));
  const returned = Math.max(0, Math.min(delivered, item.returnedQuantity ?? 0));
  return delivered - returned;
};

export function orderRevenue(order: FinancialOrder): number {
  if (order.status !== 'delivered') return 0;
  return fromMinor(
    order.items.reduce(
      (sum, item) => sum + toMinor(item.sellingPrice) * netDeliveredQuantity(item),
      0,
    ),
  );
}

export function orderProductCost(order: FinancialOrder): number {
  if (order.status !== 'delivered') return 0;
  return fromMinor(
    order.items.reduce(
      (sum, item) => sum + toMinor(item.purchaseCost) * netDeliveredQuantity(item),
      0,
    ),
  );
}

export function orderOperatingCost(order: FinancialOrder): number {
  if (order.status !== 'delivered' && order.status !== 'returned') return 0;
  return addMoney(order.deliveryCost, order.codFee, order.advertisingCost, order.otherCost);
}

export function orderNetProfit(order: FinancialOrder): number {
  return subtractMoney(orderRevenue(order), orderProductCost(order), orderOperatingCost(order));
}

export const realizedRevenue = (orders: FinancialOrder[]) =>
  addMoney(...orders.map(orderRevenue));

export const totalExpenses = (expenses: Pick<Expense, 'amount'>[]) =>
  addMoney(...expenses.map((expense) => expense.amount));

export const includedAdvertisingSpend = (
  records: Array<Pick<AdvertisingRecord, 'adSpend' | 'includeInNetProfit'>>,
) =>
  addMoney(
    ...records
      .filter((record) => record.includeInNetProfit !== false)
      .map((record) => record.adSpend),
  );

export function netProfit(
  orders: FinancialOrder[],
  expenses: Pick<Expense, 'amount'>[],
  advertising: Array<Pick<AdvertisingRecord, 'adSpend' | 'includeInNetProfit'>> = [],
): number {
  return subtractMoney(
    addMoney(...orders.map(orderNetProfit)),
    totalExpenses(expenses),
    includedAdvertisingSpend(advertising),
  );
}

export const profitMargin = (profit: number, revenue: number): number =>
  safeDivide(profit, revenue) * 100;

export const roas = (attributedRevenue: number, advertisingSpend: number): number =>
  safeDivide(attributedRevenue, advertisingSpend);

export const averageOrderValue = (revenue: number, deliveredOrders: number): number =>
  safeDivide(revenue, deliveredOrders);

export function returnRate(orders: Pick<Order, 'status'>[]): number {
  const returned = orders.filter((order) => order.status === 'returned').length;
  const eligible = orders.filter((order) =>
    ['shipped', 'delivered', 'returned'].includes(order.status),
  ).length;
  return safeDivide(returned, eligible) * 100;
}

export const costPerDeliveredOrder = (advertisingSpend: number, deliveredOrders: number): number =>
  safeDivide(advertisingSpend, deliveredOrders);

export const returnLoss = (orders: FinancialOrder[]): number =>
  Math.abs(addMoney(...orders.filter((order) => order.status === 'returned').map(orderNetProfit)));

export const inventoryValuation = (
  products: Pick<Product, 'purchasePrice' | 'currentStock'>[],
): number =>
  fromMinor(
    products.reduce(
      (sum, product) => sum + toMinor(product.purchasePrice) * Math.max(0, product.currentStock),
      0,
    ),
  );

export const potentialInventoryRevenue = (
  products: Pick<Product, 'sellingPrice' | 'currentStock'>[],
): number =>
  fromMinor(
    products.reduce(
      (sum, product) => sum + toMinor(product.sellingPrice) * Math.max(0, product.currentStock),
      0,
    ),
  );

import type { AdvertisingRecord, Expense, Order, Product } from '../../domain/types';
import {
  averageOrderValue,
  costPerDeliveredOrder,
  includedAdvertisingSpend,
  inventoryValuation,
  netProfit,
  orderNetProfit,
  orderRevenue,
  potentialInventoryRevenue,
  profitMargin,
  realizedRevenue,
  returnLoss,
  returnRate,
  roas,
  totalExpenses,
} from '../../calculations/finance';
import { addMoney, safeDivide } from '../../calculations/money';

export interface DateRange {
  start?: string;
  end?: string;
}

const inRange = (date: string, range: DateRange) =>
  (!range.start || date >= range.start) && (!range.end || date <= range.end);

export function buildAnalytics(
  orders: Order[],
  expenses: Expense[],
  products: Product[],
  advertising: AdvertisingRecord[],
  range: DateRange = {},
) {
  const scopedOrders = orders.filter((order) => inRange(order.date, range));
  const scopedExpenses = expenses.filter((expense) => inRange(expense.date, range));
  const scopedAds = advertising.filter((record) => inRange(record.date, range));
  const revenue = realizedRevenue(scopedOrders);
  const expenseTotal = totalExpenses(scopedExpenses);
  const profit = netProfit(scopedOrders, scopedExpenses, scopedAds);
  const deliveredOrders = scopedOrders.filter((order) => order.status === 'delivered');
  const adSpend = addMoney(...scopedAds.map((record) => record.adSpend));
  const includedAdSpend = includedAdvertisingSpend(scopedAds);
  const excludedAdSpend = addMoney(adSpend, -includedAdSpend);
  const attributedRevenue = addMoney(...scopedAds.map((record) => record.attributedRevenue));
  const adDeliveredOrders = scopedAds.reduce((sum, record) => sum + record.deliveredOrders, 0);

  const monthlyMap = new Map<string, { month: string; revenue: number; expenses: number; profit: number; orders: number }>();
  const month = (date: string) => {
    const key = date.slice(0, 7);
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, { month: key, revenue: 0, expenses: 0, profit: 0, orders: 0 });
    }
    return monthlyMap.get(key)!;
  };
  scopedOrders.forEach((order) => {
    const row = month(order.date);
    row.revenue = addMoney(row.revenue, orderRevenue(order));
    row.profit = addMoney(row.profit, orderNetProfit(order));
    row.orders += 1;
  });
  scopedExpenses.forEach((expense) => {
    const row = month(expense.date);
    row.expenses = addMoney(row.expenses, expense.amount);
    row.profit = addMoney(row.profit, -expense.amount);
  });
  scopedAds
    .filter((record) => record.includeInNetProfit !== false)
    .forEach((record) => {
      const row = month(record.date);
      row.expenses = addMoney(row.expenses, record.adSpend);
      row.profit = addMoney(row.profit, -record.adSpend);
    });

  const productMap = new Map<string, { name: string; quantity: number; revenue: number; productCost: number; grossProfit: number }>();
  deliveredOrders.forEach((order) => {
    order.items.forEach((item) => {
      const row = productMap.get(item.productName) ?? {
        name: item.productName,
        quantity: 0,
        revenue: 0,
        productCost: 0,
        grossProfit: 0,
      };
      const netQuantity = Math.max(0, Math.min(item.quantity, item.deliveredQuantity ?? item.quantity) - Math.min(item.deliveredQuantity ?? item.quantity, item.returnedQuantity ?? 0));
      row.quantity += netQuantity;
      row.revenue = addMoney(row.revenue, item.sellingPrice * netQuantity);
      row.productCost = addMoney(row.productCost, item.purchaseCost * netQuantity);
      row.grossProfit = addMoney(row.grossProfit, (item.sellingPrice - item.purchaseCost) * netQuantity);
      productMap.set(item.productName, row);
    });
  });

  const expenseMap = new Map<string, number>();
  scopedExpenses.forEach((expense) => {
    expenseMap.set(expense.category, addMoney(expenseMap.get(expense.category) ?? 0, expense.amount));
  });

  const statusMap = new Map<string, number>();
  scopedOrders.forEach((order) => {
    statusMap.set(order.status, (statusMap.get(order.status) ?? 0) + 1);
  });

  return {
    orders: scopedOrders,
    expenses: scopedExpenses,
    revenue,
    expenseTotal,
    profit,
    margin: profitMargin(profit, revenue),
    totalOrders: scopedOrders.length,
    deliveredOrders: deliveredOrders.length,
    returnedOrders: scopedOrders.filter((order) => order.status === 'returned').length,
    pendingOrders: scopedOrders.filter((order) =>
      ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status),
    ).length,
    averageOrderValue: averageOrderValue(revenue, deliveredOrders.length),
    returnRate: returnRate(scopedOrders),
    returnLoss: returnLoss(scopedOrders),
    adSpend,
    includedAdSpend,
    excludedAdSpend,
    attributedRevenue,
    roas: roas(attributedRevenue, adSpend),
    costPerDeliveredAdOrder: costPerDeliveredOrder(adSpend, adDeliveredOrders),
    inventoryValue: inventoryValuation(products),
    potentialInventoryRevenue: potentialInventoryRevenue(products),
    lowStockProducts: products.filter((product) => product.currentStock <= product.minimumStock),
    monthly: [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month)),
    topProducts: [...productMap.values()].sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 10),
    expenseBreakdown: [...expenseMap.entries()]
      .map(([name, value]) => ({ name, value, share: safeDivide(value, expenseTotal) * 100 }))
      .sort((a, b) => b.value - a.value),
    statusBreakdown: [...statusMap.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value),
  };
}

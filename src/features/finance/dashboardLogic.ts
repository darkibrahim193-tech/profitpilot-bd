import type { AdvertisingRecord, Expense, Order } from '../../domain/types';

export type DashboardRange = 'all' | 'month' | 'year' | 'custom';

export interface DateRange {
  from: string;
  to: string;
}

const paisa = (value: number) => Math.round((Number.isFinite(value) ? value : 0) * 100);
const taka = (value: number) => value / 100;

export function rangeFor(
  range: DashboardRange,
  custom: DateRange,
  now = new Date(),
): DateRange | null {
  if (range === 'all') return null;
  if (range === 'custom') return custom;
  const year = now.getFullYear();
  const month = now.getMonth();
  const start = range === 'month' ? new Date(year, month, 1) : new Date(year, 0, 1);
  const end = range === 'month' ? new Date(year, month + 1, 0) : new Date(year, 11, 31);
  const iso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { from: iso(start), to: iso(end) };
}

export const inRange = (date: string, range: DateRange | null) =>
  !range || (date >= range.from && date <= range.to);

const netQuantity = (item: Order['items'][number]) => {
  const delivered = Math.max(0, Math.min(item.quantity, item.deliveredQuantity ?? item.quantity));
  return delivered - Math.max(0, Math.min(delivered, item.returnedQuantity ?? 0));
};

export const orderRevenue = (order: Order) =>
  order.status === 'delivered'
    ? taka(order.items.reduce((sum, item) => sum + paisa(item.sellingPrice) * netQuantity(item), 0))
    : 0;

export const orderProductCost = (order: Order) =>
  order.status === 'delivered'
    ? taka(order.items.reduce((sum, item) => sum + paisa(item.purchaseCost) * netQuantity(item), 0))
    : 0;

export const orderOperatingCost = (order: Order) =>
  order.status === 'delivered' || order.status === 'returned'
    ? taka(
        paisa(order.deliveryCost) +
          paisa(order.codFee) +
          paisa(order.advertisingCost) +
          paisa(order.otherCost),
      )
    : 0;

export const orderNetProfit = (order: Order) =>
  orderRevenue(order) - orderProductCost(order) - orderOperatingCost(order);

export interface DashboardSummary {
  revenue: number;
  expenses: number;
  advertisingSpend: number;
  netProfit: number;
  totalOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  pendingOrders: number;
  profitMargin: number;
  averageOrderValue: number;
  returnLoss: number;
}

export function dashboardSummary(orders: Order[], expenses: Expense[], advertising: AdvertisingRecord[] = []): DashboardSummary {
  const revenue = orders.reduce((sum, order) => sum + orderRevenue(order), 0);
  const expenseTotal = taka(expenses.reduce((sum, expense) => sum + paisa(expense.amount), 0));
  const orderProfit = orders.reduce((sum, order) => sum + orderNetProfit(order), 0);
  const deliveredOrders = orders.filter((order) => order.status === 'delivered').length;
  const returnedOrders = orders.filter((order) => order.status === 'returned').length;
  const advertisingSpend = taka(advertising.filter((record) => record.includeInNetProfit !== false).reduce((sum, record) => sum + paisa(record.adSpend), 0));
  const netProfit = orderProfit - expenseTotal - advertisingSpend;
  return {
    revenue,
    expenses: expenseTotal,
    advertisingSpend,
    netProfit,
    totalOrders: orders.length,
    deliveredOrders,
    returnedOrders,
    pendingOrders: orders.filter((order) =>
      ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status),
    ).length,
    profitMargin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
    averageOrderValue: deliveredOrders > 0 ? revenue / deliveredOrders : 0,
    returnLoss: Math.abs(
      orders
        .filter((order) => order.status === 'returned')
        .reduce((sum, order) => sum + orderNetProfit(order), 0),
    ),
  };
}

export function trendData(orders: Order[], expenses: Expense[], groupBy: 'day' | 'month', advertising: AdvertisingRecord[] = []) {
  const map = new Map<string, { label: string; revenue: number; profit: number; expenses: number }>();
  const keyFor = (date: string) => (groupBy === 'month' ? date.slice(0, 7) : date);
  const labelFor = (key: string) => {
    const date = new Date(`${groupBy === 'month' ? `${key}-01` : key}T00:00:00`);
    return date.toLocaleDateString('en-GB', groupBy === 'month' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
  };
  const ensure = (date: string) => {
    const key = keyFor(date);
    if (!map.has(key)) map.set(key, { label: labelFor(key), revenue: 0, profit: 0, expenses: 0 });
    return map.get(key)!;
  };
  orders.forEach((order) => {
    const row = ensure(order.date);
    row.revenue += orderRevenue(order);
    row.profit += orderNetProfit(order);
  });
  expenses.forEach((expense) => {
    const row = ensure(expense.date);
    row.expenses += expense.amount;
    row.profit -= expense.amount;
  });
  advertising
    .filter((record) => record.includeInNetProfit !== false)
    .forEach((record) => {
      const row = ensure(record.date);
      row.expenses += record.adSpend;
      row.profit -= record.adSpend;
    });
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
}

export function expenseBreakdown(expenses: Expense[]) {
  const map = new Map<string, number>();
  expenses.forEach((expense) => map.set(expense.category, (map.get(expense.category) ?? 0) + expense.amount));
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function orderStatusData(orders: Order[]) {
  const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
  return statuses
    .map((status) => ({
      name: status[0].toUpperCase() + status.slice(1),
      value: orders.filter((order) => order.status === status).length,
    }))
    .filter((item) => item.value > 0);
}

export function periodSummaries(orders: Order[], expenses: Expense[], groupBy: 'month' | 'year', advertising: AdvertisingRecord[] = []) {
  const keys = new Set([
    ...orders.map((order) => order.date.slice(0, groupBy === 'month' ? 7 : 4)),
    ...expenses.map((expense) => expense.date.slice(0, groupBy === 'month' ? 7 : 4)),
    ...advertising.map((record) => record.date.slice(0, groupBy === 'month' ? 7 : 4)),
  ]);
  return [...keys]
    .sort()
    .reverse()
    .map((key) => {
      const periodOrders = orders.filter((order) => order.date.startsWith(key));
      const periodExpenses = expenses.filter((expense) => expense.date.startsWith(key));
      const periodAds = advertising.filter((record) => record.date.startsWith(key));
      const summary = dashboardSummary(periodOrders, periodExpenses, periodAds);
      const label =
        groupBy === 'month'
          ? new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
          : key;
      return { key, label, ...summary };
    });
}

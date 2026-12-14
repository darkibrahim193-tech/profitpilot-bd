import type { AppData } from '../../types';
import { orderProfit, orderRevenue } from '../orders/orderLogic';
import { totalExpenses } from '../expenses/expenseLogic';

export interface FinanceSummary {
  revenue: number;
  orderProfit: number;
  expenses: number;
  netProfit: number;
  totalOrders: number;
  delivered: number;
  returned: number;
  pending: number;
  returnRatePercent: number;
  averageOrderValue: number;
  marginPercent: number;
}

export function financeSummary(data: AppData): FinanceSummary {
  const revenue = data.orders.reduce((sum, o) => sum + orderRevenue(o), 0);
  const profit = data.orders.reduce((sum, o) => sum + orderProfit(o), 0);
  const expenses = totalExpenses(data.expenses);
  const delivered = data.orders.filter((o) => o.status === 'delivered').length;
  const returned = data.orders.filter((o) => o.status === 'returned').length;
  const finished = delivered + returned;
  return {
    revenue,
    orderProfit: profit,
    expenses,
    netProfit: profit - expenses,
    totalOrders: data.orders.length,
    delivered,
    returned,
    pending: data.orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length,
    returnRatePercent: finished ? (returned / finished) * 100 : 0,
    averageOrderValue: delivered ? revenue / delivered : 0,
    marginPercent: revenue ? ((profit - expenses) / revenue) * 100 : 0,
  };
}

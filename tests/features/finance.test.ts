import { describe, expect, it } from 'vitest';
import { sampleData } from '../../src/services/storage';
import { financeSummary } from '../../src/features/finance/financeLogic';
import { orderProfit } from '../../src/features/orders/orderLogic';

describe('finance summary', () => {
  it('summarizes sample business data', () => {
    const data = sampleData();
    const summary = financeSummary(data);
    expect(summary.totalOrders).toBe(4);
    expect(summary.delivered).toBe(2);
    expect(summary.returned).toBe(1);
    expect(summary.returnRatePercent).toBeCloseTo(33.33, 1);
    expect(summary.expenses).toBe(2900);
  });

  it('counts courier, packaging and ads as return loss', () => {
    const returned = sampleData().orders.find((order) => order.status === 'returned')!;
    expect(orderProfit(returned)).toBe(-230);
  });
});

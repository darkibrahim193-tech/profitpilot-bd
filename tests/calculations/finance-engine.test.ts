import { describe, expect, it } from 'vitest';
import { addMoney, formatMoney, percentOfMoney } from '../../src/calculations/money';
import {
  averageOrderValue,
  costPerDeliveredOrder,
  inventoryValuation,
  netProfit,
  orderNetProfit,
  profitMargin,
  returnLoss,
  returnRate,
  roas,
  totalExpenses,
} from '../../src/calculations/finance';
import { calculateProductProfit } from '../../src/calculations/profit';

const delivered = {
  status: 'delivered' as const,
  items: [{ quantity: 3, deliveredQuantity: 2, sellingPrice: 999.99, purchaseCost: 500.25 }],
  deliveryCost: 120,
  codFee: 20,
  advertisingCost: 150,
  otherCost: 10,
};

describe('Phase 04 financial calculation engine', () => {
  it('uses integer paisa arithmetic for decimal money', () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(percentOfMoney(1410, 1)).toBe(14.1);
    expect(formatMoney(1234567.5)).toBe('৳12,34,567.50');
    expect(formatMoney(-250)).toBe('-৳250');
  });

  it('calculates product profit, margin and break-even price', () => {
    const result = calculateProductProfit({
      productName: 'Earbuds',
      purchaseCost: 650,
      sellingPrice: 1290,
      packagingCost: 20,
      advertisingCost: 120,
      deliveryCost: 120,
      codCharge: 1,
      codChargeType: 'percent',
      otherCost: 0,
      quantity: 2,
    });
    expect(result.grossRevenue).toBe(2580);
    expect(result.codChargeAmount).toBe(25.8);
    expect(result.netProfit).toBe(2580 - 1300 - 285.8);
    expect(result.profitPerUnit).toBeCloseTo(497.1);
    expect(result.breakEvenSellingPrice).toBeLessThan(1290);
    expect(result.isProfitable).toBe(true);
  });

  it('handles zero quantity and zero denominators safely', () => {
    const result = calculateProductProfit({
      productName: '',
      purchaseCost: 0,
      sellingPrice: 0,
      packagingCost: 0,
      advertisingCost: 0,
      deliveryCost: 0,
      codCharge: 0,
      codChargeType: 'fixed',
      otherCost: 0,
      quantity: 0,
    });
    expect(result.netProfit).toBe(0);
    expect(result.profitMargin).toBe(0);
    expect(roas(1000, 0)).toBe(0);
    expect(averageOrderValue(1000, 0)).toBe(0);
    expect(costPerDeliveredOrder(500, 0)).toBe(0);
    expect(profitMargin(100, 0)).toBe(0);
  });

  it('supports partially delivered quantities', () => {
    expect(orderNetProfit(delivered)).toBeCloseTo(1999.98 - 1000.5 - 300);
  });

  it('separates returned and cancelled orders from realized sales', () => {
    const returned = { ...delivered, status: 'returned' as const };
    const cancelled = { ...delivered, status: 'cancelled' as const };
    expect(orderNetProfit(returned)).toBe(-300);
    expect(orderNetProfit(cancelled)).toBe(0);
    expect(returnLoss([delivered, returned, cancelled])).toBe(300);
    expect(returnRate([delivered, returned, cancelled])).toBe(50);
  });

  it('calculates expenses, inventory value and net profit once', () => {
    const expenses = [{ amount: 100.1 }, { amount: 200.2 }];
    expect(totalExpenses(expenses as never)).toBe(300.3);
    expect(netProfit([delivered], expenses as never)).toBeCloseTo(699.48 - 300.3);
    expect(
      inventoryValuation([
        { purchasePrice: 650, currentStock: 10 },
        { purchasePrice: 420.5, currentStock: 4 },
      ]),
    ).toBe(8182);
  });
});

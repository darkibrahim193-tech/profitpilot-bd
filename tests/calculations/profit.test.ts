import { describe, expect, it } from 'vitest';
import { calculateProfit } from '../../src/calculations/profit';

describe('calculateProfit', () => {
  it('calculates a profitable delivered order', () => {
    const result = calculateProfit({
      sellingPrice: 1290, productCost: 650, quantity: 1, deliveryCharge: 120,
      courierCost: 120, packagingCost: 20, adsCost: 120,
      paymentFeePercent: 1, returnRatePercent: 10, returnCharge: 60,
    });
    expect(result.revenue).toBe(1410);
    expect(result.netProfit).toBeGreaterThan(400);
    expect(result.breakEvenPrice).toBeLessThan(1290);
    expect(result.breakEvenRoas).toBeGreaterThan(1);
  });

  it('reports a loss when costs are too high', () => {
    const result = calculateProfit({
      sellingPrice: 500, productCost: 650, quantity: 1, deliveryCharge: 0,
      courierCost: 120, packagingCost: 20, adsCost: 100,
      paymentFeePercent: 1, returnRatePercent: 20, returnCharge: 60,
    });
    expect(result.netProfit).toBeLessThan(0);
  });
});

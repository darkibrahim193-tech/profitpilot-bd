import { describe, expect, it } from 'vitest';
import { calculateAds } from '../../src/calculations/roas';
import { calculateCourier } from '../../src/calculations/courier';

describe('ads and courier calculations', () => {
  it('calculates ROAS and CPA', () => {
    const result = calculateAds({
      adSpend: 3000, impressions: 50000, clicks: 1500,
      orders: 30, revenue: 38700, profitBeforeAds: 12000,
    });
    expect(result.roas).toBeCloseTo(12.9);
    expect(result.cpa).toBe(100);
    expect(result.verdict).toBe('profitable');
  });

  it('adds extra weight and COD fee', () => {
    const result = calculateCourier({
      zone: 'outside-dhaka', weightKg: 2.2, codAmount: 2000,
      insideDhakaCharge: 60, outsideDhakaCharge: 120,
      extraKgCharge: 20, codFeePercent: 1,
    });
    expect(result.weightCharge).toBe(40);
    expect(result.codFee).toBe(20);
    expect(result.totalCharge).toBe(180);
    expect(result.sellerReceives).toBe(1820);
  });
});

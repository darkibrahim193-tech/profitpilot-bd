import { describe, expect, it } from 'vitest';
import {
  calculateAdvertising,
  calculateCourierScenario,
} from '../../src/calculations/courierAds';
import { advertisingSchema, courierSchema } from '../../src/domain/schemas';

describe('Phase 07 courier calculator', () => {
  const input = {
    zone: 'outside-dhaka' as const,
    weightKg: 2.2,
    codAmountPerParcel: 1410,
    deliveredParcels: 10,
    returnedParcels: 2,
    insideDhakaCharge: 60,
    outsideDhakaCharge: 120,
    extraKgCharge: 20,
    codPercent: 1,
    codFixedCharge: 5,
    returnCharge: 60,
    chargeDeliveryOnReturns: true,
  };

  it('calculates delivery, COD, return loss and seller receipt', () => {
    const result = calculateCourierScenario(input);
    expect(result.extraWeightCharge).toBe(40);
    expect(result.deliveryChargePerParcel).toBe(160);
    expect(result.codFeePerDeliveredParcel).toBe(19.1);
    expect(result.deliveredDeliveryCost).toBe(1600);
    expect(result.totalCodFees).toBe(191);
    expect(result.totalReturnCost).toBe(440);
    expect(result.totalCourierCost).toBe(2231);
    expect(result.sellerReceives).toBe(11869);
    expect(result.returnRatePercent).toBeCloseTo(16.67, 2);
  });

  it('can exclude delivery charge from returned parcels', () => {
    const result = calculateCourierScenario({ ...input, chargeDeliveryOnReturns: false });
    expect(result.returnCostPerParcel).toBe(60);
    expect(result.totalReturnCost).toBe(120);
  });

  it('handles zero parcels without invalid numbers', () => {
    const result = calculateCourierScenario({ ...input, deliveredParcels: 0, returnedParcels: 0 });
    expect(result.totalCourierCost).toBe(0);
    expect(result.costPerDeliveredParcel).toBe(0);
    expect(result.returnRatePercent).toBe(0);
  });

  it('validates negative and invalid courier values', () => {
    expect(courierSchema.safeParse({ ...input, weightKg: 0 }).success).toBe(false);
    expect(courierSchema.safeParse({ ...input, deliveredParcels: -1 }).success).toBe(false);
    expect(courierSchema.safeParse(input).success).toBe(true);
  });
});

describe('Phase 07 advertising calculator', () => {
  const input = {
    adSpend: 3000,
    attributedRevenue: 38700,
    orders: 30,
    deliveredOrders: 24,
    clicks: 1500,
    impressions: 50000,
    profitBeforeAds: 12000,
  };

  it('calculates ROAS, CPA, conversion, CTR and net result', () => {
    const result = calculateAdvertising(input);
    expect(result.roas).toBe(12.9);
    expect(result.costPerOrder).toBe(100);
    expect(result.costPerDeliveredOrder).toBe(125);
    expect(result.conversionRatePercent).toBe(2);
    expect(result.deliveredConversionRatePercent).toBe(1.6);
    expect(result.ctrPercent).toBe(3);
    expect(result.costPerClick).toBe(2);
    expect(result.costPerThousandImpressions).toBe(60);
    expect(result.breakEvenRoas).toBe(3.225);
    expect(result.netAfterAds).toBe(9000);
    expect(result.deliveredRatePercent).toBe(80);
  });

  it('handles zero campaign values safely', () => {
    const result = calculateAdvertising({
      adSpend: 0,
      attributedRevenue: 0,
      orders: 0,
      deliveredOrders: 0,
      clicks: 0,
      impressions: 0,
      profitBeforeAds: 0,
    });
    expect(Object.values(result).every(Number.isFinite)).toBe(true);
    expect(result.roas).toBe(0);
  });

  it('rejects delivered orders above total orders', () => {
    expect(
      advertisingSchema.safeParse({
        ...input,
        date: '2026-12-14',
        campaignName: 'Test campaign',
        deliveredOrders: 31,
      }).success,
    ).toBe(false);
  });
});

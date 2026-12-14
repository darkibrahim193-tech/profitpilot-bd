import { addMoney, fromMinor, multiplyMoney, safeDivide, subtractMoney, toMinor } from './money';

export interface CourierInput {
  zone: 'inside-dhaka' | 'outside-dhaka';
  weightKg: number;
  codAmountPerParcel: number;
  deliveredParcels: number;
  returnedParcels: number;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  extraKgCharge: number;
  codPercent: number;
  codFixedCharge: number;
  returnCharge: number;
  chargeDeliveryOnReturns: boolean;
}

export interface CourierResult {
  baseCharge: number;
  extraWeightCharge: number;
  deliveryChargePerParcel: number;
  codFeePerDeliveredParcel: number;
  deliveredDeliveryCost: number;
  totalCodFees: number;
  returnCostPerParcel: number;
  totalReturnCost: number;
  totalCourierCost: number;
  collectedCod: number;
  sellerReceives: number;
  costPerDeliveredParcel: number;
  returnRatePercent: number;
}

export function calculateCourierScenario(input: CourierInput): CourierResult {
  const baseCharge = input.zone === 'inside-dhaka' ? input.insideDhakaCharge : input.outsideDhakaCharge;
  const extraKg = Math.max(0, Math.ceil(input.weightKg) - 1);
  const extraWeightCharge = multiplyMoney(input.extraKgCharge, extraKg);
  const deliveryChargePerParcel = addMoney(baseCharge, extraWeightCharge);
  const codFeePerDeliveredParcel = addMoney(
    fromMinor(Math.round((toMinor(input.codAmountPerParcel) * input.codPercent) / 100)),
    input.codFixedCharge,
  );
  const deliveredDeliveryCost = multiplyMoney(deliveryChargePerParcel, input.deliveredParcels);
  const totalCodFees = multiplyMoney(codFeePerDeliveredParcel, input.deliveredParcels);
  const returnCostPerParcel = addMoney(
    input.returnCharge,
    input.chargeDeliveryOnReturns ? deliveryChargePerParcel : 0,
  );
  const totalReturnCost = multiplyMoney(returnCostPerParcel, input.returnedParcels);
  const totalCourierCost = addMoney(deliveredDeliveryCost, totalCodFees, totalReturnCost);
  const collectedCod = multiplyMoney(input.codAmountPerParcel, input.deliveredParcels);
  return {
    baseCharge,
    extraWeightCharge,
    deliveryChargePerParcel,
    codFeePerDeliveredParcel,
    deliveredDeliveryCost,
    totalCodFees,
    returnCostPerParcel,
    totalReturnCost,
    totalCourierCost,
    collectedCod,
    sellerReceives: subtractMoney(collectedCod, totalCourierCost),
    costPerDeliveredParcel: safeDivide(totalCourierCost, input.deliveredParcels),
    returnRatePercent:
      safeDivide(input.returnedParcels, input.deliveredParcels + input.returnedParcels) * 100,
  };
}

export interface AdvertisingInput {
  adSpend: number;
  attributedRevenue: number;
  orders: number;
  deliveredOrders: number;
  clicks: number;
  impressions: number;
  profitBeforeAds: number;
}

export interface AdvertisingResult {
  roas: number;
  costPerOrder: number;
  costPerDeliveredOrder: number;
  conversionRatePercent: number;
  deliveredConversionRatePercent: number;
  ctrPercent: number;
  costPerClick: number;
  costPerThousandImpressions: number;
  averageAttributedOrderValue: number;
  breakEvenRoas: number;
  netAfterAds: number;
  deliveredRatePercent: number;
}

export function calculateAdvertising(input: AdvertisingInput): AdvertisingResult {
  return {
    roas: safeDivide(input.attributedRevenue, input.adSpend),
    costPerOrder: safeDivide(input.adSpend, input.orders),
    costPerDeliveredOrder: safeDivide(input.adSpend, input.deliveredOrders),
    conversionRatePercent: safeDivide(input.orders, input.clicks) * 100,
    deliveredConversionRatePercent: safeDivide(input.deliveredOrders, input.clicks) * 100,
    ctrPercent: safeDivide(input.clicks, input.impressions) * 100,
    costPerClick: safeDivide(input.adSpend, input.clicks),
    costPerThousandImpressions: safeDivide(input.adSpend, input.impressions) * 1000,
    averageAttributedOrderValue: safeDivide(input.attributedRevenue, input.orders),
    breakEvenRoas:
      input.profitBeforeAds > 0 ? safeDivide(input.attributedRevenue, input.profitBeforeAds) : 0,
    netAfterAds: subtractMoney(input.profitBeforeAds, input.adSpend),
    deliveredRatePercent: safeDivide(input.deliveredOrders, input.orders) * 100,
  };
}

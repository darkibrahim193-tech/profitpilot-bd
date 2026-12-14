import { addMoney, fromMinor, percentOfMoney, safeDivide, subtractMoney, toMinor } from './money';

export interface ProductProfitInput {
  productName: string;
  purchaseCost: number;
  sellingPrice: number;
  packagingCost: number;
  advertisingCost: number;
  deliveryCost: number;
  codCharge: number;
  codChargeType: 'fixed' | 'percent';
  otherCost: number;
  quantity: number;
}

export interface ProductProfitResult {
  grossRevenue: number;
  productCostTotal: number;
  codChargeAmount: number;
  operatingCostTotal: number;
  totalCost: number;
  netProfit: number;
  profitPerUnit: number;
  profitMargin: number;
  markupPercent: number;
  breakEvenSellingPrice: number;
  isProfitable: boolean;
}

const nonNegative = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

export function calculateProductProfit(input: ProductProfitInput): ProductProfitResult {
  const quantity = Math.max(0, Math.floor(nonNegative(input.quantity)));
  const grossRevenue = fromMinor(toMinor(nonNegative(input.sellingPrice)) * quantity);
  const productCostTotal = fromMinor(toMinor(nonNegative(input.purchaseCost)) * quantity);
  const codChargeAmount =
    input.codChargeType === 'percent'
      ? percentOfMoney(grossRevenue, Math.min(100, nonNegative(input.codCharge)))
      : nonNegative(input.codCharge);
  const operatingCostTotal = addMoney(
    nonNegative(input.packagingCost),
    nonNegative(input.advertisingCost),
    nonNegative(input.deliveryCost),
    codChargeAmount,
    nonNegative(input.otherCost),
  );
  const totalCost = addMoney(productCostTotal, operatingCostTotal);
  const netProfit = subtractMoney(grossRevenue, totalCost);

  const fixedOperatingCost = addMoney(
    nonNegative(input.packagingCost),
    nonNegative(input.advertisingCost),
    nonNegative(input.deliveryCost),
    input.codChargeType === 'fixed' ? nonNegative(input.codCharge) : 0,
    nonNegative(input.otherCost),
  );
  const codRate = input.codChargeType === 'percent' ? Math.min(99, nonNegative(input.codCharge)) / 100 : 0;
  const breakEvenSellingPrice =
    quantity > 0
      ? fromMinor(toMinor((productCostTotal + fixedOperatingCost) / quantity / (1 - codRate)))
      : 0;

  return {
    grossRevenue,
    productCostTotal,
    codChargeAmount,
    operatingCostTotal,
    totalCost,
    netProfit,
    profitPerUnit: safeDivide(netProfit, quantity),
    profitMargin: safeDivide(netProfit, grossRevenue) * 100,
    markupPercent: safeDivide(netProfit, productCostTotal) * 100,
    breakEvenSellingPrice: Math.max(0, breakEvenSellingPrice),
    isProfitable: netProfit > 0,
  };
}

/** Backward-compatible calculator used by the earlier interface. */
export interface ProfitInput {
  sellingPrice: number;
  productCost: number;
  quantity: number;
  deliveryCharge: number;
  courierCost: number;
  packagingCost: number;
  adsCost: number;
  paymentFeePercent: number;
  returnRatePercent: number;
  returnCharge: number;
}

export interface ProfitResult {
  revenue: number;
  productCostTotal: number;
  paymentFee: number;
  expectedReturnLoss: number;
  totalCost: number;
  netProfit: number;
  profitPerOrder: number;
  marginPercent: number;
  markupPercent: number;
  breakEvenPrice: number;
  breakEvenRoas: number;
}

export function calculateProfit(input: ProfitInput): ProfitResult {
  const quantity = Math.max(1, Math.floor(nonNegative(input.quantity)));
  const revenue = addMoney(
    fromMinor(toMinor(nonNegative(input.sellingPrice)) * quantity),
    nonNegative(input.deliveryCharge),
  );
  const productCostTotal = fromMinor(toMinor(nonNegative(input.productCost)) * quantity);
  const paymentFee = percentOfMoney(revenue, Math.min(100, nonNegative(input.paymentFeePercent)));
  const expectedReturnLoss = percentOfMoney(
    addMoney(input.courierCost, input.returnCharge, input.packagingCost),
    Math.min(100, nonNegative(input.returnRatePercent)),
  );
  const totalCost = addMoney(
    productCostTotal,
    input.courierCost,
    input.packagingCost,
    input.adsCost,
    paymentFee,
    expectedReturnLoss,
  );
  const netProfit = subtractMoney(revenue, totalCost);
  const fixedCost = subtractMoney(
    addMoney(productCostTotal, input.courierCost, input.packagingCost, input.adsCost, expectedReturnLoss),
    input.deliveryCharge,
  );
  const feeRate = Math.min(99, nonNegative(input.paymentFeePercent)) / 100;
  const contributionBeforeAds = subtractMoney(revenue, subtractMoney(totalCost, input.adsCost));

  return {
    revenue,
    productCostTotal,
    paymentFee,
    expectedReturnLoss,
    totalCost,
    netProfit,
    profitPerOrder: netProfit,
    marginPercent: safeDivide(netProfit, revenue) * 100,
    markupPercent: safeDivide(netProfit, productCostTotal) * 100,
    breakEvenPrice: Math.max(0, fromMinor(toMinor(fixedCost / quantity / (1 - feeRate)))),
    breakEvenRoas: contributionBeforeAds > 0 ? safeDivide(revenue, contributionBeforeAds) : 0,
  };
}

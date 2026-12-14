export interface CourierInput {
  zone: 'inside-dhaka' | 'outside-dhaka';
  weightKg: number;
  codAmount: number;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  extraKgCharge: number;
  codFeePercent: number;
}

export interface CourierResult {
  baseCharge: number;
  weightCharge: number;
  codFee: number;
  totalCharge: number;
  sellerReceives: number;
}

export function calculateCourier(input: CourierInput): CourierResult {
  const baseCharge =
    input.zone === 'inside-dhaka' ? input.insideDhakaCharge : input.outsideDhakaCharge;
  const extraKg = Math.max(0, Math.ceil(Math.max(0, input.weightKg) - 1));
  const weightCharge = extraKg * Math.max(0, input.extraKgCharge);
  const codFee = (Math.max(0, input.codAmount) * Math.max(0, input.codFeePercent)) / 100;
  const totalCharge = baseCharge + weightCharge + codFee;
  return {
    baseCharge,
    weightCharge,
    codFee,
    totalCharge,
    sellerReceives: Math.max(0, input.codAmount) - totalCharge,
  };
}

export const isNonNegative = (value: number) => Number.isFinite(value) && value >= 0;
export const isPositive = (value: number) => Number.isFinite(value) && value > 0;
export const isPercent = (value: number) => isNonNegative(value) && value <= 100;
export const isBdPhone = (value: string) => /^01[3-9]\d{8}$/.test(value.replace(/[\s-]/g, ''));

export function validateProfitInputs(values: Record<string, number>): string[] {
  return Object.entries(values)
    .filter(([, value]) => !isNonNegative(value))
    .map(([key]) => `${key} must be zero or more.`);
}

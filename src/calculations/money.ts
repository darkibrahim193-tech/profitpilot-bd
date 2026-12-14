/**
 * Money is calculated in integer minor units (paisa for BDT) to avoid
 * binary floating-point drift such as 0.1 + 0.2 !== 0.3.
 */
export const toMinor = (value: number): number =>
  Number.isFinite(value) ? Math.round(value * 100) : 0;

export const fromMinor = (value: number): number =>
  Number.isFinite(value) ? Math.round(value) / 100 : 0;

export const addMoney = (...values: number[]): number =>
  fromMinor(values.reduce((sum, value) => sum + toMinor(value), 0));

export const subtractMoney = (value: number, ...values: number[]): number =>
  fromMinor(toMinor(value) - values.reduce((sum, item) => sum + toMinor(item), 0));

export const multiplyMoney = (value: number, quantity: number): number =>
  fromMinor(toMinor(value) * (Number.isFinite(quantity) ? quantity : 0));

export const percentOfMoney = (value: number, percent: number): number =>
  fromMinor((toMinor(value) * (Number.isFinite(percent) ? percent : 0)) / 100);

export const safeDivide = (numerator: number, denominator: number): number =>
  Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0
    ? numerator / denominator
    : 0;

export const formatMoney = (value: number, symbol = '৳'): string => {
  const rounded = fromMinor(toMinor(value));
  const sign = rounded < 0 ? '-' : '';
  const absolute = Math.abs(rounded);
  const formatted = absolute.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(absolute) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${symbol}${formatted}`;
};

export const money = (value: number): string =>
  `৳${Math.round(value).toLocaleString('en-IN')}`;

export const percent = (value: number, digits = 1): string =>
  `${Number.isFinite(value) ? value.toFixed(digits) : '0.0'}%`;

export const number = (value: number, digits = 2): string =>
  Number.isFinite(value) ? value.toFixed(digits) : '0.00';

export const today = (): string => new Date().toISOString().slice(0, 10);

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

import type { AppData } from '../types';
import { emptyData } from './storage';

export function makeBackup(data: AppData): string {
  return JSON.stringify({ app: 'PROFITPILOT-BD', exportedAt: new Date().toISOString(), data }, null, 2);
}

export function parseBackup(text: string): AppData {
  const parsed = JSON.parse(text) as { data?: AppData } | AppData;
  const data = ('data' in parsed && parsed.data ? parsed.data : parsed) as AppData;
  if (!data || !Array.isArray(data.products) || !Array.isArray(data.orders) || !Array.isArray(data.expenses)) {
    throw new Error('This file is not a valid PROFITPILOT-BD backup.');
  }
  return { ...emptyData(), ...data, settings: { ...emptyData().settings, ...data.settings } };
}

import type { AppData } from '../types';
import { today } from '../utils/format';

export const STORAGE_KEY = 'profitpilot-bd-data-v1';

export const emptyData = (): AppData => ({
  products: [],
  orders: [],
  expenses: [],
  settings: {
    businessName: 'My Online Shop',
    ownerName: '',
    insideDhakaCharge: 60,
    outsideDhakaCharge: 120,
    extraKgCharge: 20,
    codFeePercent: 1,
    returnCharge: 60,
  },
});

export const sampleData = (): AppData => {
  const base = emptyData();
  const d = (daysAgo: number) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().slice(0, 10);
  };
  return {
    ...base,
    settings: { ...base.settings, businessName: 'Sample BD Shop' },
    products: [
      { id: 'p1', name: 'Wireless Earbuds', sku: 'EAR-001', cost: 650, price: 1290, stock: 42, lowStockAt: 10 },
      { id: 'p2', name: 'Mini Neck Fan', sku: 'FAN-002', cost: 420, price: 890, stock: 8, lowStockAt: 10 },
      { id: 'p3', name: 'LED Strip Light 5m', sku: 'LED-003', cost: 380, price: 790, stock: 65, lowStockAt: 15 },
    ],
    orders: [
      { id: 'o1', date: d(0), customer: 'Rahim Uddin', phone: '01712345678', district: 'Dhaka', productName: 'Wireless Earbuds', quantity: 1, sellingPrice: 1290, productCost: 650, deliveryCharge: 60, courierCost: 60, packagingCost: 20, adsCost: 120, status: 'delivered' },
      { id: 'o2', date: d(1), customer: 'Fatema Akter', phone: '01812345678', district: 'Chattogram', productName: 'Mini Neck Fan', quantity: 2, sellingPrice: 890, productCost: 420, deliveryCharge: 120, courierCost: 120, packagingCost: 30, adsCost: 150, status: 'delivered' },
      { id: 'o3', date: d(2), customer: 'Karim Hasan', phone: '01912345678', district: 'Sylhet', productName: 'LED Strip Light 5m', quantity: 1, sellingPrice: 790, productCost: 380, deliveryCharge: 120, courierCost: 120, packagingCost: 20, adsCost: 90, status: 'returned' },
      { id: 'o4', date: today(), customer: 'Nusrat Jahan', phone: '01612345678', district: 'Khulna', productName: 'Wireless Earbuds', quantity: 1, sellingPrice: 1290, productCost: 650, deliveryCharge: 120, courierCost: 120, packagingCost: 20, adsCost: 110, status: 'confirmed' },
    ],
    expenses: [
      { id: 'e1', date: d(1), category: 'Facebook Ads', amount: 1500, note: 'Earbuds campaign' },
      { id: 'e2', date: d(3), category: 'Packaging', amount: 600, note: 'Boxes and tape' },
      { id: 'e3', date: d(5), category: 'Internet', amount: 800, note: 'Monthly broadband' },
    ],
  };
};

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleData();
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
      return sampleData();
    }
    return { ...emptyData(), ...parsed, settings: { ...emptyData().settings, ...parsed.settings } };
  } catch {
    return sampleData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Embedded preview viewers may block local storage; the app stays usable.
  }
}

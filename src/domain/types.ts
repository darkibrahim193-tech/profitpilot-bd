export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export interface Product {
  id: string;
  name: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minimumStock: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId?: string;
  productName: string;
  quantity: number;
  deliveredQuantity?: number;
  returnedQuantity?: number;
  sellingPrice: number;
  purchaseCost: number;
}

export interface Order {
  id: string;
  date: string;
  customerReference: string;
  items: OrderItem[];
  deliveryCost: number;
  codFee: number;
  advertisingCost: number;
  otherCost: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'stock-in' | 'stock-out' | 'sale' | 'return' | 'adjustment';
  quantity: number;
  note: string;
  date: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdvertisingRecord {
  id: string;
  date: string;
  campaignName: string;
  adSpend: number;
  attributedRevenue: number;
  orders: number;
  deliveredOrders: number;
  clicks: number;
  impressions: number;
  /**
   * Source-of-truth switch for campaign spend. When true (including legacy
   * records where it is undefined), adSpend is deducted once in net profit.
   * Turn it off only when the same spend is already in order costs/expenses.
   */
  includeInNetProfit?: boolean;
}

export interface AppSettings {
  id: 'main';
  businessName: string;
  ownerName: string;
  logoDataUrl: string;
  currency: string;
  currencySymbol: string;
  dateFormat: 'DD MMM YYYY' | 'YYYY-MM-DD' | 'DD/MM/YYYY';
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  extraKgCharge: number;
  codPercent: number;
  codFixedCharge: number;
  returnCharge: number;
  expenseCategories: string[];
}

export const defaultSettings: AppSettings = {
  id: 'main',
  businessName: 'My Business',
  ownerName: '',
  logoDataUrl: '',
  currency: 'BDT',
  currencySymbol: '৳',
  dateFormat: 'DD MMM YYYY',
  insideDhakaCharge: 60,
  outsideDhakaCharge: 120,
  extraKgCharge: 20,
  codPercent: 1,
  codFixedCharge: 0,
  returnCharge: 60,
  expenseCategories: [
    'Advertising',
    'Packaging',
    'Delivery',
    'Office',
    'Salary',
    'Software',
    'Utilities',
    'Other',
  ],
};

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'returned' | 'cancelled';

export interface Product {
  id: string;
  name: string;
  sku: string;
  cost: number;
  price: number;
  stock: number;
  lowStockAt: number;
}

export interface Order {
  id: string;
  date: string;
  customer: string;
  phone: string;
  district: string;
  productName: string;
  quantity: number;
  sellingPrice: number;
  productCost: number;
  deliveryCharge: number;
  courierCost: number;
  packagingCost: number;
  adsCost: number;
  status: OrderStatus;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
}

export interface Settings {
  businessName: string;
  ownerName: string;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  extraKgCharge: number;
  codFeePercent: number;
  returnCharge: number;
}

export interface AppData {
  products: Product[];
  orders: Order[];
  expenses: Expense[];
  settings: Settings;
}

export interface DataActions {
  addProduct: (product: Omit<Product, 'id'>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (id: string, change: number) => void;
  addOrder: (order: Omit<Order, 'id'>) => void;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  deleteOrder: (id: string) => void;
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  deleteExpense: (id: string) => void;
  updateSettings: (settings: Settings) => void;
  replaceData: (data: AppData) => void;
  clearData: () => void;
  loadSampleData: () => void;
}

export interface PageProps {
  data: AppData;
  actions: DataActions;
}

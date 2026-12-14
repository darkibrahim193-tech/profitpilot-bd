import {
  BarChart3,
  Calculator,
  FileBarChart,
  LayoutDashboard,
  Megaphone,
  Package,
  ReceiptText,
  Settings,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from 'lucide-react';

export interface AppRoute {
  id: string;
  path: string;
  label: string;
  icon: LucideIcon;
}

export const routes = [
  { id: 'dashboard', path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profit', path: '/profit-calculator', label: 'Profit Calculator', icon: Calculator },
  { id: 'orders', path: '/orders', label: 'Orders', icon: ShoppingBag },
  { id: 'inventory', path: '/inventory', label: 'Inventory', icon: Package },
  { id: 'courier', path: '/courier-calculator', label: 'Courier Calculator', icon: Truck },
  { id: 'ads', path: '/ads-calculator', label: 'Ads Calculator', icon: Megaphone },
  { id: 'expenses', path: '/expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'analytics', path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', path: '/reports', label: 'Reports', icon: FileBarChart },
  { id: 'settings', path: '/settings', label: 'Settings', icon: Settings },
] as const;

export type RouteId = (typeof routes)[number]['id'];

import type { Product } from '../../types';

export const stockValue = (products: Product[]) =>
  products.reduce((sum, p) => sum + p.stock * p.cost, 0);

export const potentialRevenue = (products: Product[]) =>
  products.reduce((sum, p) => sum + p.stock * p.price, 0);

export const lowStockProducts = (products: Product[]) =>
  products.filter((p) => p.stock <= p.lowStockAt);

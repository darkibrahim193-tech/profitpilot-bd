import { z } from 'zod';

const money = z.number().finite().min(0, 'Amount cannot be negative.');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.');
const quantity = z.number().int().min(1, 'Quantity must be at least 1.');

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required.'),
  category: z.string().trim().min(1, 'Category is required.'),
  purchasePrice: money,
  sellingPrice: money,
  currentStock: z.number().int().min(0, 'Stock cannot be negative.'),
  minimumStock: z.number().int().min(0, 'Minimum stock cannot be negative.'),
});

export const orderItemSchema = z.object({
  productId: z.string().optional(),
  productName: z.string().trim().min(1, 'Product name is required.'),
  quantity,
  deliveredQuantity: z.number().int().min(0).optional(),
  returnedQuantity: z.number().int().min(0).optional(),
  sellingPrice: money,
  purchaseCost: money,
}).superRefine((item, context) => {
  const delivered = item.deliveredQuantity ?? item.quantity;
  if (delivered > item.quantity) {
    context.addIssue({ code: 'custom', path: ['deliveredQuantity'], message: 'Delivered quantity cannot exceed ordered quantity.' });
  }
  if ((item.returnedQuantity ?? 0) > delivered) {
    context.addIssue({ code: 'custom', path: ['returnedQuantity'], message: 'Returned quantity cannot exceed delivered quantity.' });
  }
});

export const orderSchema = z.object({
  id: z.string().trim().min(1, 'Order ID is required.'),
  date: isoDate,
  customerReference: z.string().trim().max(120),
  items: z.array(orderItemSchema).min(1, 'Add at least one product.'),
  deliveryCost: money,
  codFee: money,
  advertisingCost: money,
  otherCost: money,
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'returned',
  ]),
});

export const expenseSchema = z.object({
  date: isoDate,
  category: z.string().trim().min(1, 'Category is required.'),
  amount: z.number().finite().positive('Amount must be greater than zero.'),
  note: z.string().trim().max(300),
});

export const settingsSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required.'),
  ownerName: z.string().trim().max(120),
  currency: z.string().trim().min(1),
  currencySymbol: z.string().trim().min(1).max(8),
  insideDhakaCharge: money,
  outsideDhakaCharge: money,
  extraKgCharge: money,
  codPercent: z.number().finite().min(0).max(100),
  codFixedCharge: money,
  returnCharge: money,
  expenseCategories: z.array(z.string().trim().min(1)).min(1),
});

export const productProfitSchema = z
  .object({
    productName: z.string().trim().max(160),
    purchaseCost: money,
    sellingPrice: money,
    packagingCost: money,
    advertisingCost: money,
    deliveryCost: money,
    codCharge: money,
    codChargeType: z.enum(['fixed', 'percent']),
    otherCost: money,
    quantity: z.number().int().min(1, 'Quantity must be at least 1.'),
  })
  .superRefine((value, context) => {
    if (value.codChargeType === 'percent' && value.codCharge > 100) {
      context.addIssue({
        code: 'custom',
        path: ['codCharge'],
        message: 'COD percentage cannot be more than 100%.',
      });
    }
  });

const count = z.number().int().min(0, 'Count cannot be negative.');

export const courierSchema = z.object({
  weightKg: z.number().finite().positive('Weight must be greater than zero.'),
  codAmountPerParcel: money,
  deliveredParcels: count,
  returnedParcels: count,
  insideDhakaCharge: money,
  outsideDhakaCharge: money,
  extraKgCharge: money,
  codPercent: z.number().finite().min(0).max(100),
  codFixedCharge: money,
  returnCharge: money,
});

export const advertisingSchema = z
  .object({
    date: isoDate,
    campaignName: z.string().trim().min(1, 'Campaign name is required.').max(160),
    adSpend: money,
    attributedRevenue: money,
    orders: count,
    deliveredOrders: count,
    clicks: count,
    impressions: count,
    profitBeforeAds: z.number().finite(),
    includeInNetProfit: z.boolean().optional(),
  })
  .superRefine((value, context) => {
    if (value.deliveredOrders > value.orders) {
      context.addIssue({
        code: 'custom',
        path: ['deliveredOrders'],
        message: 'Delivered orders cannot be more than total orders.',
      });
    }
    if (value.clicks > value.impressions && value.impressions > 0) {
      context.addIssue({
        code: 'custom',
        path: ['clicks'],
        message: 'Clicks cannot be more than impressions.',
      });
    }
  });

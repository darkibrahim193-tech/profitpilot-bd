import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import { db, type ProfitPilotDatabase } from '../db/database';
import type { AdvertisingRecord, Expense, Order, Product } from '../domain/types';
import { buildAnalytics, type DateRange } from '../features/analytics/analyticsLogic';
import { orderNetProfit, orderRevenue } from '../calculations/finance';
import { formatMoney } from '../calculations/money';
import { getSettings } from './settingsService';
import { downloadBlob } from './download';

export interface ReportData {
  orders: Order[];
  expenses: Expense[];
  products: Product[];
  advertising: AdvertisingRecord[];
}

export async function loadReportData(database: ProfitPilotDatabase = db): Promise<ReportData> {
  const [orders, expenses, products, advertising] = await Promise.all([
    database.orders.toArray(),
    database.expenses.toArray(),
    database.products.toArray(),
    database.advertisingRecords.toArray(),
  ]);
  return { orders, expenses, products, advertising };
}

export function safeCsvRows(rows: Array<Record<string, unknown>>) {
  return rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value,
      ]),
    ),
  );
}

export function toCsv(rows: Array<Record<string, unknown>>): string {
  return Papa.unparse(safeCsvRows(rows));
}

export function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  downloadBlob(filename, toCsv(rows), 'text/csv;charset=utf-8');
}

const inRange = (date: string, range: DateRange) =>
  (!range.start || date >= range.start) && (!range.end || date <= range.end);

export function reportRows(data: ReportData, range: DateRange) {
  const orders = data.orders.filter((order) => inRange(order.date, range));
  const expenses = data.expenses.filter((expense) => inRange(expense.date, range));
  const advertising = data.advertising.filter((record) => inRange(record.date, range));
  const analytics = buildAnalytics(data.orders, data.expenses, data.products, data.advertising, range);

  return {
    analytics,
    summary: [
      { Metric: 'Realized revenue', Value: analytics.revenue },
      { Metric: 'Global expenses', Value: analytics.expenseTotal },
      { Metric: 'Net profit', Value: analytics.profit },
      { Metric: 'Profit margin %', Value: Number(analytics.margin.toFixed(2)) },
      { Metric: 'Total orders', Value: analytics.totalOrders },
      { Metric: 'Delivered orders', Value: analytics.deliveredOrders },
      { Metric: 'Returned orders', Value: analytics.returnedOrders },
      { Metric: 'Return rate %', Value: Number(analytics.returnRate.toFixed(2)) },
      { Metric: 'Return loss', Value: analytics.returnLoss },
      { Metric: 'Advertising spend', Value: analytics.adSpend },
      { Metric: 'Campaign ad spend included in net profit', Value: analytics.includedAdSpend },
      { Metric: 'Campaign ad spend excluded (already recorded elsewhere)', Value: analytics.excludedAdSpend },
      { Metric: 'Attributed advertising revenue', Value: analytics.attributedRevenue },
      { Metric: 'ROAS', Value: Number(analytics.roas.toFixed(2)) },
      { Metric: 'Inventory value', Value: analytics.inventoryValue },
    ],
    orders: orders.map((order) => ({
      'Order ID': order.id,
      Date: order.date,
      'Customer reference': order.customerReference,
      Items: order.items.map((item) => `${item.productName} x ${item.quantity}`).join('; '),
      Status: order.status,
      'Realized revenue': orderRevenue(order),
      'Delivery cost': order.deliveryCost,
      'COD fee': order.codFee,
      'Advertising allocation': order.advertisingCost,
      'Other cost': order.otherCost,
      'Order profit': orderNetProfit(order),
    })),
    products: data.products.map((product) => ({
      'Product ID': product.id,
      Product: product.name,
      Category: product.category,
      'Purchase price': product.purchasePrice,
      'Selling price': product.sellingPrice,
      'Current stock': product.currentStock,
      'Minimum stock': product.minimumStock,
      'Stock value': product.currentStock * product.purchasePrice,
    })),
    expenses: expenses.map((expense) => ({
      Date: expense.date,
      Category: expense.category,
      Amount: expense.amount,
      Note: expense.note,
    })),
    advertising: advertising.map((record) => ({
      Date: record.date,
      Campaign: record.campaignName,
      'Ad spend': record.adSpend,
      'Attributed revenue': record.attributedRevenue,
      Orders: record.orders,
      'Delivered orders': record.deliveredOrders,
      Clicks: record.clicks,
      Impressions: record.impressions,
      'Included in net profit': record.includeInNetProfit === false ? 'No - already recorded elsewhere' : 'Yes - deducted once',
    })),
    monthly: analytics.monthly.map((row) => ({
      Month: row.month,
      Revenue: row.revenue,
      'Global expenses': row.expenses,
      'Net profit': row.profit,
      Orders: row.orders,
    })),
    productPerformance: analytics.topProducts.map((product) => ({
      Product: product.name,
      Quantity: product.quantity,
      Revenue: product.revenue,
      'Product cost': product.productCost,
      'Gross profit': product.grossProfit,
    })),
    expenseCategories: analytics.expenseBreakdown.map((row) => ({
      Category: row.name,
      Amount: row.value,
      'Share %': Number(row.share.toFixed(2)),
    })),
  };
}

export async function downloadPdfReport(data: ReportData, range: DateRange) {
  const settings = await getSettings();
  const rows = reportRows(data, range);
  const analytics = rows.analytics;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;
  const line = (text: string, size = 11, bold = false, gap = 7) => {
    if (y > 280) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.text(text, 16, y);
    y += gap;
  };
  const moneyLine = (label: string, value: number) => line(`${label}: ${formatMoney(value)}`);

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('ProfitPilot BD', 16, 15);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Know Your Profit. Control Your Business.', 16, 23);
  doc.text(`Business: ${settings.businessName}`, 16, 30);
  doc.setTextColor(23, 32, 51);
  y = 46;
  line('Business Report', 17, true, 9);
  line(`Period: ${range.start || 'All time'} to ${range.end || 'Today'}`);
  line(`Generated: ${new Date().toLocaleString('en-GB')}`, 10, false, 10);
  moneyLine('Realized revenue', analytics.revenue);
  moneyLine('Global expenses', analytics.expenseTotal);
  moneyLine('Net profit', analytics.profit);
  line(`Profit margin: ${analytics.margin.toFixed(1)}%`);
  line(`Orders: ${analytics.totalOrders} | Delivered: ${analytics.deliveredOrders} | Returned: ${analytics.returnedOrders}`);
  line(`Return rate: ${analytics.returnRate.toFixed(1)}%`);
  moneyLine('Return loss', analytics.returnLoss);
  moneyLine('Advertising spend', analytics.adSpend);
  moneyLine('Campaign ad spend included in net profit', analytics.includedAdSpend);
  moneyLine('Campaign ad spend excluded (already recorded elsewhere)', analytics.excludedAdSpend);
  line(`ROAS: ${analytics.roas.toFixed(2)}`);
  moneyLine('Inventory value', analytics.inventoryValue);

  y += 5;
  line('Monthly Summary', 15, true, 9);
  if (rows.monthly.length) {
    rows.monthly.forEach((row) =>
      line(`${row.Month} | Revenue ${formatMoney(Number(row.Revenue))} | Expenses ${formatMoney(Number(row['Global expenses']))} | Profit ${formatMoney(Number(row['Net profit']))}`),
    );
  } else line('No monthly records in this period.');

  y += 5;
  line('Top Products by Gross Profit', 15, true, 9);
  if (rows.productPerformance.length) {
    rows.productPerformance.forEach((row) =>
      line(`${row.Product} | Qty ${row.Quantity} | Revenue ${formatMoney(Number(row.Revenue))} | Gross profit ${formatMoney(Number(row['Gross profit']))}`),
    );
  } else line('No delivered product sales in this period.');

  y += 5;
  line('Expense Categories', 15, true, 9);
  if (rows.expenseCategories.length) {
    rows.expenseCategories.forEach((row) =>
      line(`${row.Category}: ${formatMoney(Number(row.Amount))} (${row['Share %']}%)`),
    );
  } else line('No global expenses in this period.');

  y += 8;
  line('Created by DARK IBRAHIM', 11, true);
  line('Data was generated locally from records stored in this browser.', 9);
  doc.save(`profitpilot-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

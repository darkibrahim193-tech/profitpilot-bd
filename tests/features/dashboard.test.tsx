import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Expense, Order } from '../../src/domain/types';
import {
  dashboardSummary,
  periodSummaries,
  rangeFor,
  trendData,
} from '../../src/features/finance/dashboardLogic';
import { Layout } from '../../src/components/layout/Layout';

const order = (overrides: Partial<Order>): Order => ({
  id: 'PP-1001',
  date: '2026-12-10',
  customerReference: 'Customer A',
  items: [
    {
      id: 'item-1',
      orderId: 'PP-1001',
      productName: 'Earbuds',
      quantity: 2,
      sellingPrice: 1000,
      purchaseCost: 600,
    },
  ],
  deliveryCost: 120,
  codFee: 20,
  advertisingCost: 100,
  otherCost: 10,
  status: 'delivered',
  createdAt: '2026-12-10T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
  ...overrides,
});

const expense: Expense = {
  id: 'expense-1',
  date: '2026-12-11',
  category: 'Office',
  amount: 150,
  note: 'Internet',
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

describe('Phase 03 dashboard logic', () => {
  it('counts only delivered orders as revenue and subtracts expenses once', () => {
    const summary = dashboardSummary(
      [
        order({}),
        order({ id: 'PP-1002', status: 'pending' }),
        order({ id: 'PP-1003', status: 'returned', deliveryCost: 120, codFee: 0, advertisingCost: 50, otherCost: 0 }),
      ],
      [expense],
    );
    expect(summary.revenue).toBe(2000);
    expect(summary.expenses).toBe(150);
    expect(summary.netProfit).toBe(2000 - 1200 - 250 - 170 - 150);
    expect(summary.deliveredOrders).toBe(1);
    expect(summary.returnedOrders).toBe(1);
    expect(summary.pendingOrders).toBe(1);
    expect(summary.averageOrderValue).toBe(2000);
  });

  it('builds month ranges, trends and period summaries', () => {
    expect(rangeFor('month', { from: '', to: '' }, new Date(2026, 11, 14))).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
    expect(trendData([order({})], [expense], 'month')[0].label).toContain('Dec');
    expect(periodSummaries([order({})], [expense], 'year')[0].label).toBe('2026');
  });

  it('renders real navigation links with the active page marked', () => {
    render(
      <MemoryRouter initialEntries={['/orders']}>
        <Layout businessName="Test Shop">
          <p>Page content</p>
        </Layout>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument();
  });
});

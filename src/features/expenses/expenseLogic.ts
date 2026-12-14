import type { Expense } from '../../types';

export const totalExpenses = (expenses: Expense[]) =>
  expenses.reduce((sum, e) => sum + e.amount, 0);

export function expensesByCategory(expenses: Expense[]): Array<{ label: string; value: number }> {
  const map = new Map<string, number>();
  expenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

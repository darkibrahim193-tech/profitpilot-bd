import { db, type ProfitPilotDatabase } from '../db/database';
import type { Expense } from '../domain/types';
import { expenseSchema } from '../domain/schemas';
import { uid } from '../utils/format';

export type ExpenseInput = Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>;

export async function saveExpense(
  input: ExpenseInput,
  database: ProfitPilotDatabase = db,
  editingId?: string,
): Promise<Expense> {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Expense information is invalid.');
  }
  const existing = editingId ? await database.expenses.get(editingId) : undefined;
  if (editingId && !existing) throw new Error('This expense no longer exists.');
  const now = new Date().toISOString();
  const expense: Expense = {
    id: existing?.id ?? uid(),
    date: input.date,
    category: input.category.trim(),
    amount: input.amount,
    note: input.note.trim(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.expenses.put(expense);
  return expense;
}

export async function deleteExpense(
  id: string,
  database: ProfitPilotDatabase = db,
): Promise<void> {
  await database.expenses.delete(id);
}

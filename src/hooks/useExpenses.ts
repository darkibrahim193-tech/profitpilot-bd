import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Expense } from '../domain/types';
import { deleteExpense, saveExpense, type ExpenseInput } from '../services/expenseService';
import { getSettings } from '../services/settingsService';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [records, settings] = await Promise.all([db.expenses.toArray(), getSettings()]);
      setExpenses(records.sort((a, b) => b.date.localeCompare(a.date)));
      setCategories(
        [...new Set([...settings.expenseCategories, ...records.map((record) => record.category)])].sort(),
      );
      setError('');
    } catch {
      setError('Expenses could not be loaded from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (input: ExpenseInput, editingId?: string) => {
      await saveExpense(input, db, editingId);
      await reload();
    },
    [reload],
  );
  const remove = useCallback(
    async (id: string) => {
      await deleteExpense(id);
      await reload();
    },
    [reload],
  );

  return { expenses, categories, loading, error, reload, save, remove };
}

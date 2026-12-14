import { db, type ProfitPilotDatabase } from '../db/database';
import { defaultSettings, type AppSettings } from '../domain/types';
import { settingsSchema } from '../domain/schemas';

export async function getSettings(
  database: ProfitPilotDatabase = db,
): Promise<AppSettings> {
  const saved = await database.settings.get('main');
  return { ...defaultSettings, ...saved, id: 'main' };
}

export async function saveSettings(
  settings: AppSettings,
  database: ProfitPilotDatabase = db,
): Promise<AppSettings> {
  const parsed = settingsSchema.safeParse(settings);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Settings are invalid.');
  }
  const next = { ...settings, id: 'main' as const };
  await database.settings.put(next);
  return next;
}

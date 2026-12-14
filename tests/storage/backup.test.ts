import { describe, expect, it } from 'vitest';
import { makeBackup, parseBackup } from '../../src/services/backup';
import { sampleData } from '../../src/services/storage';

describe('backup', () => {
  it('round-trips business data', () => {
    const data = sampleData();
    const restored = parseBackup(makeBackup(data));
    expect(restored.products).toHaveLength(data.products.length);
    expect(restored.orders).toHaveLength(data.orders.length);
    expect(restored.settings.businessName).toBe(data.settings.businessName);
  });

  it('rejects invalid backup files', () => {
    expect(() => parseBackup('{"hello":"world"}')).toThrow();
  });
});

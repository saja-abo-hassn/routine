import { describe, expect, it } from 'vitest';
import { PreferenceSchema } from './preferences.js';

describe('PreferenceSchema', () => {
  it('accepts the supported language and theme values at record version 1', () => {
    expect(
      PreferenceSchema.safeParse({
        language: 'ar',
        theme: 'dark',
        version: 1,
      }).success,
    ).toBe(true);
  });

  it.each([
    { language: 'fr', theme: 'light', version: 1 },
    { language: 'en', theme: 'system', version: 1 },
    { language: 'en', theme: 'dark', version: 2 },
  ])('rejects unsupported or stale preference records: %o', (record) => {
    expect(PreferenceSchema.safeParse(record).success).toBe(false);
  });
});

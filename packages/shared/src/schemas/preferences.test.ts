import { describe, expect, it } from 'vitest';
import { PreferenceSchema } from './preferences.js';

describe('PreferenceSchema', () => {
  it.each(['light', 'sunset', 'dark', 'auto'] as const)(
    'accepts the supported language and %s theme values at record version 1',
    (theme) => {
      expect(
        PreferenceSchema.safeParse({
          language: 'ar',
          theme,
          version: 1,
        }).success,
      ).toBe(true);
    },
  );

  it.each([
    { language: 'fr', theme: 'light', version: 1 },
    { language: 'en', theme: 'system', version: 1 },
    { language: 'en', theme: 'dark', version: 2 },
  ])('rejects unsupported or stale preference records: %o', (record) => {
    expect(PreferenceSchema.safeParse(record).success).toBe(false);
  });
});

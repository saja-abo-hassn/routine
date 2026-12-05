import { describe, expect, it } from 'vitest';
import { PasswordResetTokenModel } from './password-reset-token.model.js';
import { RefreshTokenModel } from './refresh-token.model.js';
import { UserModel } from './user.model.js';

describe('Auth Mongoose models', () => {
  it('enforces User schema constraints and defaults', () => {
    const valid = new UserModel({
      fullName: 'Saja Hasan',
      email: 'SAJA@Routine.Dev',
      passwordHash: '$2b$12$abcdefghijklmnopqrstuv',
    });

    expect(valid.validateSync()).toBeUndefined();
    expect(valid.email).toBe('saja@routine.dev');
    expect(valid.preferredLanguage).toBe('en');
    expect(valid.timezone).toBe('UTC');
    expect(valid.dailyWaterTargetMl).toBe(2500);

    const invalid = new UserModel({
      fullName: 'A',
      email: 'user@test.com',
      passwordHash: 'hash',
      preferredLanguage: 'fr',
      dailyWaterTargetMl: 100,
    });
    const err = invalid.validateSync();
    expect(err?.errors.fullName).toBeDefined();
    expect(err?.errors.preferredLanguage).toBeDefined();
    expect(err?.errors.dailyWaterTargetMl).toBeDefined();
  });

  it('defines TTL indexes on RefreshToken and PasswordResetToken schemas', () => {
    const refreshIndexes = RefreshTokenModel.schema.indexes();
    const resetIndexes = PasswordResetTokenModel.schema.indexes();

    expect(
      refreshIndexes.some(
        ([fields, options]) => fields.expiresAt === 1 && options?.expireAfterSeconds === 0,
      ),
    ).toBe(true);
    expect(
      resetIndexes.some(
        ([fields, options]) => fields.expiresAt === 1 && options?.expireAfterSeconds === 0,
      ),
    ).toBe(true);
  });
});

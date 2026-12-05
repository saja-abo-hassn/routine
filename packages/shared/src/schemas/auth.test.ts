import { describe, expect, it } from 'vitest';
import {
  ForgotPasswordRequestSchema,
  ResetPasswordFormSchema,
  SignInRequestSchema,
  SignUpFormSchema,
  SignUpRequestSchema,
  UpdatePreferencesSchema,
} from './auth.js';

describe('Auth schemas', () => {
  it('normalizes email and applies defaults on SignUpRequestSchema', () => {
    const parsed = SignUpRequestSchema.parse({
      fullName: '  Saja Hasan  ',
      email: '  Saja@Example.COM ',
      password: 'Password1',
    });

    expect(parsed).toEqual({
      fullName: 'Saja Hasan',
      email: 'saja@example.com',
      password: 'Password1',
      preferredLanguage: 'en',
      timezone: 'UTC',
    });
  });

  it('rejects weak passwords and mismatched confirmPassword on SignUpFormSchema', () => {
    expect(
      SignUpFormSchema.safeParse({
        fullName: 'Saja',
        email: 'saja@example.com',
        password: 'weak',
        confirmPassword: 'weak',
      }).success,
    ).toBe(false);

    expect(
      SignUpFormSchema.safeParse({
        fullName: 'Saja',
        email: 'saja@example.com',
        password: 'Password1',
        confirmPassword: 'Password2',
      }).success,
    ).toBe(false);
  });

  it('validates sign-in, forgot password, and reset password forms', () => {
    expect(
      SignInRequestSchema.safeParse({ email: 'USER@Test.io', password: 'Password1' }).success,
    ).toBe(true);
    expect(ForgotPasswordRequestSchema.safeParse({ email: 'not-an-email' }).success).toBe(false);
    expect(
      ResetPasswordFormSchema.safeParse({
        token: 'a'.repeat(32),
        password: 'NewPassword1',
        confirmPassword: 'NewPassword1',
      }).success,
    ).toBe(true);
  });

  it('validates IANA timezones and hydration targets in preferences', () => {
    expect(
      UpdatePreferencesSchema.safeParse({
        preferredLanguage: 'ar',
        timezone: 'Asia/Amman',
        dailyWaterTargetMl: 2500,
      }).success,
    ).toBe(true);

    expect(
      UpdatePreferencesSchema.safeParse({
        timezone: 'Mars/Olympus',
      }).success,
    ).toBe(false);

    expect(UpdatePreferencesSchema.safeParse({}).success).toBe(false);
  });
});

import { z } from 'zod';

export const LanguageSchema = z.enum(['ar', 'en']);
export type Language = z.infer<typeof LanguageSchema>;

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/\d/, 'Password must include at least one number');

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Please provide a valid email address'));

export const TimezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, 'Invalid IANA timezone');

export const SignUpRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: EmailSchema,
  password: PasswordSchema,
  preferredLanguage: LanguageSchema.default('en'),
  timezone: TimezoneSchema.default('UTC'),
});

export const SignUpFormSchema = SignUpRequestSchema.extend({
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match',
});

export const SignInRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Password is required').max(128),
});

export const ForgotPasswordRequestSchema = z.object({
  email: EmailSchema,
});

export const ResetPasswordRequestSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token').max(256),
  password: PasswordSchema,
});

export const ResetPasswordFormSchema = ResetPasswordRequestSchema.extend({
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match',
});

export const UpdatePreferencesSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    preferredLanguage: LanguageSchema.optional(),
    timezone: TimezoneSchema.optional(),
    dailyWaterTargetMl: z.number().int().min(500).max(8000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const AuthUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  preferredLanguage: LanguageSchema,
  timezone: z.string(),
  dailyWaterTargetMl: z.number().int(),
  createdAt: z.iso.datetime(),
  lastLoginAt: z.iso.datetime().nullable().optional(),
});

export const AuthSessionResponseSchema = z.object({
  user: AuthUserSchema,
  accessToken: z.string().min(1),
});

export type SignUpRequest = z.infer<typeof SignUpRequestSchema>;
export type SignUpFormInput = z.infer<typeof SignUpFormSchema>;
export type SignInRequest = z.infer<typeof SignInRequestSchema>;
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;
export type ResetPasswordFormInput = z.infer<typeof ResetPasswordFormSchema>;
export type UpdatePreferencesRequest = z.infer<typeof UpdatePreferencesSchema>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

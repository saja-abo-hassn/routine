import { z } from 'zod';

export const LanguageSchema = z.enum(['ar', 'en']);
export type Language = z.infer<typeof LanguageSchema>;

export const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(24, 'Username must be at most 24 characters')
  .regex(
    /^[a-z0-9](?:[a-z0-9._]*[a-z0-9])?$/,
    'Username may contain only lowercase letters, numbers, dots, and underscores',
  );

const MAX_AVATAR_DECODED_BYTES = 150 * 1024;
const AVATAR_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

function hasValidImageMagicBytes(format: string, b64: string): boolean {
  const approxBytes = Math.floor((b64.length * 3) / 4);
  if (approxBytes < 3 || approxBytes > MAX_AVATAR_DECODED_BYTES) {
    return false;
  }
  let binary: string;
  try {
    binary = atob(b64);
  } catch {
    return false;
  }
  if (binary.length > MAX_AVATAR_DECODED_BYTES) {
    return false;
  }
  const byte = (i: number) => binary.charCodeAt(i);
  if (format === 'png') {
    return (
      binary.length >= 8 &&
      byte(0) === 0x89 &&
      byte(1) === 0x50 &&
      byte(2) === 0x4e &&
      byte(3) === 0x47 &&
      byte(4) === 0x0d &&
      byte(5) === 0x0a &&
      byte(6) === 0x1a &&
      byte(7) === 0x0a
    );
  }
  if (format === 'jpeg' || format === 'jpg') {
    return binary.length >= 3 && byte(0) === 0xff && byte(1) === 0xd8 && byte(2) === 0xff;
  }
  if (format === 'webp') {
    return (
      binary.length >= 12 &&
      binary.slice(0, 4) === 'RIFF' &&
      binary.slice(8, 12) === 'WEBP'
    );
  }
  return false;
}

function isDisallowedInternalHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export const AvatarUrlSchema = z
  .string()
  .trim()
  .max(210_000, 'Avatar image is too large (max 150 KB)')
  .refine((val) => {
    if (val === '') return true;
    const match = AVATAR_DATA_URL_REGEX.exec(val);
    if (match) {
      return hasValidImageMagicBytes(match[1]!, match[2]!);
    }
    if (val.length > 500) return false;
    try {
      const u = new URL(val);
      if (u.protocol !== 'https:' || u.username || u.password) return false;
      return !isDisallowedInternalHost(u.hostname);
    } catch {
      return false;
    }
  }, 'Please provide a valid HTTPS image URL or uploaded PNG/JPEG/WebP image (max 150 KB)');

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

export const UpdateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    username: UsernameSchema.nullable().optional(),
    bio: z.string().trim().max(240).nullable().optional(),
    avatarUrl: AvatarUrlSchema.nullable().optional(),
    preferredLanguage: LanguageSchema.optional(),
    timezone: TimezoneSchema.optional(),
    dailyWaterTargetMl: z.number().int().min(500).max(8000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const UsernameAvailabilityQuerySchema = z.object({
  username: UsernameSchema,
});

export const AuthUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  username: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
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
export type UpdateProfileRequest = z.infer<typeof UpdateProfileSchema>;
export type UsernameAvailabilityQuery = z.infer<typeof UsernameAvailabilityQuerySchema>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

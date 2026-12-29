import { z } from 'zod';

const TEST_ACCESS_SECRET = 'test_access_secret_minimum_32_characters_long';
const TEST_REFRESH_SECRET = 'test_refresh_secret_minimum_32_characters_long';
const DISALLOWED_PROD_SECRETS = new Set([
  TEST_ACCESS_SECRET,
  TEST_REFRESH_SECRET,
  'change_this_dev_access_secret_minimum_32_characters',
  'change_this_dev_refresh_secret_minimum_32_characters',
]);

const EnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
    ADDITIONAL_WEB_ORIGINS: z.string().optional().default(''),
    MONGODB_URI: z
      .string()
      .trim()
      .refine(
        (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
        'MONGODB_URI must start with mongodb:// or mongodb+srv://',
      )
      .default('mongodb://127.0.0.1:27017/routine'),
    JWT_ACCESS_SECRET: z.string().min(32).optional(),
    JWT_REFRESH_SECRET: z.string().min(32).optional(),
    JWT_ACCESS_EXPIRES_IN: z.string().min(2).default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    SMTP_HOST: z.string().trim().default('127.0.0.1'),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
    SMTP_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    SMTP_FROM: z.string().trim().default('Routine <no-reply@routine.local>'),
    PASSWORD_RESET_EXPIRES_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
  })
  .transform((raw, ctx) => {
    const isTest = raw.NODE_ENV === 'test';
    const accessSecret = raw.JWT_ACCESS_SECRET ?? (isTest ? TEST_ACCESS_SECRET : undefined);
    const refreshSecret = raw.JWT_REFRESH_SECRET ?? (isTest ? TEST_REFRESH_SECRET : undefined);

    if (!accessSecret) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_ACCESS_SECRET'],
        message: 'JWT_ACCESS_SECRET (at least 32 characters) is required outside test mode',
      });
    }
    if (!refreshSecret) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET (at least 32 characters) is required outside test mode',
      });
    }

    if (raw.NODE_ENV === 'production') {
      if (accessSecret && DISALLOWED_PROD_SECRETS.has(accessSecret)) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must not use a default placeholder value in production',
        });
      }
      if (refreshSecret && DISALLOWED_PROD_SECRETS.has(refreshSecret)) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must not use a default placeholder value in production',
        });
      }
      if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct in production',
        });
      }
      if (!raw.WEB_ORIGIN.startsWith('https://')) {
        ctx.addIssue({
          code: 'custom',
          path: ['WEB_ORIGIN'],
          message: 'WEB_ORIGIN must use https:// in production',
        });
      }
    }

    return {
      ...raw,
      JWT_ACCESS_SECRET: accessSecret ?? TEST_ACCESS_SECRET,
      JWT_REFRESH_SECRET: refreshSecret ?? TEST_REFRESH_SECRET,
    };
  });

export type Environment = z.infer<typeof EnvironmentSchema>;

export function parseAllowedOrigins(webOrigin: string, additionalOrigins = ''): string[] {
  const extras = additionalOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
  return Array.from(new Set([webOrigin, ...extras]));
}

export function parseEnv(source: Record<string, string | undefined> = process.env): Environment {
  return EnvironmentSchema.parse(source);
}

let cachedEnv: Environment | null = null;

export function getEnv(): Environment {
  if (!cachedEnv) {
    cachedEnv = parseEnv();
  }
  return cachedEnv;
}

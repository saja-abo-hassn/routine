import crypto from 'node:crypto';
import type { UpdatePreferencesRequest } from '@routine/shared';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import type { Mailer, PasswordResetEmailPayload } from '../config/mailer.js';
import { createAuthenticateMiddleware } from '../middleware/authenticate.js';
import type {
  CreatePasswordResetTokenInput,
  CreateRefreshTokenInput,
  CreateUserInput,
  PasswordResetTokenRecord,
  PasswordResetTokenRepository,
  RefreshTokenRecord,
  RefreshTokenRepository,
  UserRecord,
  UserRepository,
  UserWithPasswordRecord,
} from '../repositories/auth.repository.js';
import { AuthService } from '../services/auth.service.js';
import { UserService } from '../services/user.service.js';

class InMemoryUserRepository implements UserRepository {
  private readonly items = new Map<string, UserWithPasswordRecord>();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date();
    const record: UserWithPasswordRecord = {
      id: crypto.randomUUID(),
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      preferredLanguage: input.preferredLanguage,
      timezone: input.timezone,
      dailyWaterTargetMl: 2500,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(record.id, record);
    return this.stripPassword(record);
  }

  async findById(id: string): Promise<UserRecord | null> {
    const found = this.items.get(id);
    return found ? this.stripPassword(found) : null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase();
    for (const user of this.items.values()) {
      if (user.email === normalized) return this.stripPassword(user);
    }
    return null;
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPasswordRecord | null> {
    const normalized = email.toLowerCase();
    for (const user of this.items.values()) {
      if (user.email === normalized) return { ...user };
    }
    return null;
  }

  async updateLastLogin(id: string, at: Date): Promise<void> {
    const found = this.items.get(id);
    if (found) found.lastLoginAt = at;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    const found = this.items.get(id);
    if (found) found.passwordHash = passwordHash;
  }

  async updatePreferences(id: string, patch: UpdatePreferencesRequest): Promise<UserRecord | null> {
    const found = this.items.get(id);
    if (!found) return null;
    if (patch.fullName !== undefined) found.fullName = patch.fullName;
    if (patch.preferredLanguage !== undefined) found.preferredLanguage = patch.preferredLanguage;
    if (patch.timezone !== undefined) found.timezone = patch.timezone;
    if (patch.dailyWaterTargetMl !== undefined) found.dailyWaterTargetMl = patch.dailyWaterTargetMl;
    found.updatedAt = new Date();
    return this.stripPassword(found);
  }

  private stripPassword(user: UserWithPasswordRecord): UserRecord {
    const { passwordHash: _ignored, ...rest } = user;
    void _ignored;
    return { ...rest };
  }
}

class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly items = new Map<string, RefreshTokenRecord>();

  async create(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      familyId: input.familyId,
      expiresAt: input.expiresAt,
      revokedAt: null,
      replacedByTokenHash: null,
      userAgent: input.userAgent,
    };
    this.items.set(record.tokenHash, record);
    return { ...record };
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const record = this.items.get(tokenHash);
    return record ? { ...record } : null;
  }

  async markRotated(tokenHash: string, replacedByTokenHash: string, revokedAt: Date): Promise<void> {
    const record = this.items.get(tokenHash);
    if (record) {
      record.revokedAt = revokedAt;
      record.replacedByTokenHash = replacedByTokenHash;
    }
  }

  async revokeByTokenHash(tokenHash: string, revokedAt: Date): Promise<void> {
    const record = this.items.get(tokenHash);
    if (record && record.revokedAt === null) {
      record.revokedAt = revokedAt;
    }
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    for (const record of this.items.values()) {
      if (record.familyId === familyId && record.revokedAt === null) {
        record.revokedAt = revokedAt;
      }
    }
  }

  async revokeAllForUser(userId: string, revokedAt: Date): Promise<void> {
    for (const record of this.items.values()) {
      if (record.userId === userId && record.revokedAt === null) {
        record.revokedAt = revokedAt;
      }
    }
  }
}

class InMemoryPasswordResetTokenRepository implements PasswordResetTokenRepository {
  private readonly items: PasswordResetTokenRecord[] = [];

  async invalidateUnusedForUser(userId: string, usedAt: Date): Promise<void> {
    for (const item of this.items) {
      if (item.userId === userId && item.usedAt === null) {
        item.usedAt = usedAt;
      }
    }
  }

  async create(input: CreatePasswordResetTokenInput): Promise<PasswordResetTokenRecord> {
    const record: PasswordResetTokenRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      usedAt: null,
    };
    this.items.push(record);
    return { ...record };
  }

  async findValidByTokenHash(
    tokenHash: string,
    now: Date,
  ): Promise<PasswordResetTokenRecord | null> {
    const found = this.items.find(
      (item) => item.tokenHash === tokenHash && item.usedAt === null && item.expiresAt > now,
    );
    return found ? { ...found } : null;
  }

  async markUsed(id: string, usedAt: Date): Promise<void> {
    const found = this.items.find((item) => item.id === id);
    if (found) found.usedAt = usedAt;
  }

  expireAllForTesting() {
    for (const item of this.items) {
      item.expiresAt = new Date(Date.now() - 1000);
    }
  }
}

function setupTestContext(options: { enableRateLimit?: boolean; loginMax?: number } = {}) {
  const userRepo = new InMemoryUserRepository();
  const refreshRepo = new InMemoryRefreshTokenRepository();
  const resetRepo = new InMemoryPasswordResetTokenRepository();
  const sentEmails: PasswordResetEmailPayload[] = [];
  const mailer: Mailer = {
    sendPasswordResetEmail: vi.fn(async (payload) => {
      sentEmails.push(payload);
    }),
  };

  const accessSecret = 'test_access_secret_minimum_32_characters_long';
  const refreshSecret = 'test_refresh_secret_minimum_32_characters_long';

  const authService = new AuthService(userRepo, refreshRepo, resetRepo, mailer, {
    webOrigin: 'http://localhost:5173',
    jwtAccessSecret: accessSecret,
    jwtRefreshSecret: refreshSecret,
    jwtAccessExpiresIn: '15m',
    jwtRefreshExpiresDays: 30,
    passwordResetExpiresMinutes: 30,
  });
  const userService = new UserService(userRepo);

  const app = createApp({
    webOrigin: 'http://localhost:5173',
    enableRequestLogger: false,
    auth: {
      authService,
      cookieOptions: { isProduction: false, refreshExpiresDays: 30 },
      rateLimiterOptions: {
        enabled: options.enableRateLimit ?? false,
        ...(options.loginMax !== undefined ? { loginMax: options.loginMax } : {}),
      },
    },
    users: {
      userService,
      authenticate: createAuthenticateMiddleware(accessSecret),
    },
  });

  return { app, sentEmails, resetRepo };
}

function extractRefreshCookie(headers: Record<string, unknown>): string {
  const setCookie = headers['set-cookie'];
  if (!Array.isArray(setCookie)) return '';
  return setCookie.find((entry) => entry.startsWith('routine_refresh_token=')) ?? '';
}

describe('Auth & User API', () => {
  it('supports signup, authenticated profile access, preference updates, and signout', async () => {
    const { app } = setupTestContext();

    const unauth = await request(app).get('/api/v1/users/me');
    expect(unauth.status).toBe(401);

    const signup = await request(app).post('/api/v1/auth/signup').send({
      fullName: 'Saja Hasan',
      email: 'saja@routine.dev',
      password: 'Password1',
      preferredLanguage: 'ar',
      timezone: 'Asia/Amman',
    });

    expect(signup.status).toBe(201);
    expect(signup.body.accessToken).toEqual(expect.any(String));
    expect(signup.body.user).toMatchObject({
      fullName: 'Saja Hasan',
      email: 'saja@routine.dev',
      preferredLanguage: 'ar',
      timezone: 'Asia/Amman',
      dailyWaterTargetMl: 2500,
    });
    expect(signup.body.user.passwordHash).toBeUndefined();

    const cookie = extractRefreshCookie(signup.headers);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Path=/api/v1/auth');

    const duplicate = await request(app).post('/api/v1/auth/signup').send({
      fullName: 'Saja Duplicate',
      email: 'SAJA@routine.dev',
      password: 'Password1',
    });
    expect(duplicate.status).toBe(409);

    const me = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${signup.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('saja@routine.dev');

    const updated = await request(app)
      .patch('/api/v1/users/me/preferences')
      .set('Authorization', `Bearer ${signup.body.accessToken}`)
      .send({ preferredLanguage: 'en', dailyWaterTargetMl: 3000 });
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      preferredLanguage: 'en',
      dailyWaterTargetMl: 3000,
    });

    const signout = await request(app)
      .post('/api/v1/auth/signout')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'RoutineWeb');
    expect(signout.status).toBe(200);

    const refreshAfterSignout = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'RoutineWeb');
    expect(refreshAfterSignout.status).toBe(401);
  });

  it('keeps signin errors uniform without revealing email existence', async () => {
    const { app } = setupTestContext();

    await request(app).post('/api/v1/auth/signup').send({
      fullName: 'Test User',
      email: 'user@routine.dev',
      password: 'Password1',
    });

    const wrongEmail = await request(app).post('/api/v1/auth/signin').send({
      email: 'unknown@routine.dev',
      password: 'Password1',
    });
    const wrongPass = await request(app).post('/api/v1/auth/signin').send({
      email: 'user@routine.dev',
      password: 'WrongPassword1',
    });

    expect(wrongEmail.status).toBe(401);
    expect(wrongPass.status).toBe(401);
    expect(wrongEmail.body.error).toEqual(wrongPass.body.error);
  });

  it('rotates refresh tokens and revokes the entire token family on reuse', async () => {
    const { app } = setupTestContext();

    const signup = await request(app).post('/api/v1/auth/signup').send({
      fullName: 'Rotation User',
      email: 'rotate@routine.dev',
      password: 'Password1',
    });
    const cookie1 = extractRefreshCookie(signup.headers);

    const refresh1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie1)
      .set('X-Requested-With', 'RoutineWeb');
    expect(refresh1.status).toBe(200);
    const cookie2 = extractRefreshCookie(refresh1.headers);
    expect(cookie2).not.toBe(cookie1);

    // Replay the already-rotated cookie1 -> must detect reuse and revoke cookie2 as well!
    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie1)
      .set('X-Requested-With', 'RoutineWeb');
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    const compromised = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie2)
      .set('X-Requested-With', 'RoutineWeb');
    expect(compromised.status).toBe(401);
  });

  it('handles forgot-password and reset-password securely with expiration and token invalidation', async () => {
    const { app, sentEmails, resetRepo } = setupTestContext();

    const signup = await request(app).post('/api/v1/auth/signup').send({
      fullName: 'Reset User',
      email: 'reset@routine.dev',
      password: 'Password1',
      preferredLanguage: 'ar',
    });
    const oldRefreshCookie = extractRefreshCookie(signup.headers);

    // Unknown email still returns 200 without sending email.
    const unknownForgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@routine.dev' });
    expect(unknownForgot.status).toBe(200);
    expect(sentEmails).toHaveLength(0);

    const forgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset@routine.dev' });
    expect(forgot.status).toBe(200);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]?.language).toBe('ar');

    const token = new URL(sentEmails[0]!.resetUrl).searchParams.get('token');
    expect(token).toBeTruthy();

    // Expired reset token is rejected.
    resetRepo.expireAllForTesting();
    const expiredReset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'NewPassword1' });
    expect(expiredReset.status).toBe(400);

    // Request fresh token and reset password.
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'reset@routine.dev' });
    const freshToken = new URL(sentEmails[1]!.resetUrl).searchParams.get('token');

    const resetOk = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: freshToken, password: 'NewPassword1' });
    expect(resetOk.status).toBe(200);

    // Token cannot be reused.
    const reuseReset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: freshToken, password: 'AnotherPassword1' });
    expect(reuseReset.status).toBe(400);

    // Prior refresh tokens are revoked after password reset.
    const staleRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefreshCookie)
      .set('X-Requested-With', 'RoutineWeb');
    expect(staleRefresh.status).toBe(401);

    // Old password fails, new password succeeds.
    const oldLogin = await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'reset@routine.dev', password: 'Password1' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'reset@routine.dev', password: 'NewPassword1' });
    expect(newLogin.status).toBe(200);
  });

  it('rate-limits repeated login attempts', async () => {
    const { app } = setupTestContext({ enableRateLimit: true, loginMax: 2 });

    await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'a@b.com', password: 'Password1' });
    await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'a@b.com', password: 'Password1' });

    const limited = await request(app)
      .post('/api/v1/auth/signin')
      .send({ email: 'a@b.com', password: 'Password1' });

    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('blocks CSRF attempts on cookie-authenticated refresh and signout endpoints and enforces per-account login limit across IPs', async () => {
    const { app } = setupTestContext({ enableRateLimit: true, loginMax: 5 });

    const signup = await request(app).post('/api/v1/auth/signup').send({
      fullName: 'CSRF User',
      email: 'csrf@routine.dev',
      password: 'Password1',
    });
    const cookie = extractRefreshCookie(signup.headers);

    // Missing X-Requested-With header -> 403 CSRF_BLOCKED
    const noHeaderRefresh = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(noHeaderRefresh.status).toBe(403);
    expect(noHeaderRefresh.body.error.code).toBe('CSRF_BLOCKED');

    // Cross-origin Origin header even with X-Requested-With -> 403 CSRF_BLOCKED
    const evilOriginSignout = await request(app)
      .post('/api/v1/auth/signout')
      .set('Cookie', cookie)
      .set('Origin', 'https://attacker.example')
      .set('X-Requested-With', 'RoutineWeb');
    expect(evilOriginSignout.status).toBe(403);
    expect(evilOriginSignout.body.error.code).toBe('CSRF_BLOCKED');

    // Trusted Origin + X-Requested-With -> 200 OK
    const validRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'RoutineWeb');
    expect(validRefresh.status).toBe(200);

    // Per-account login brute-force across rotated X-Forwarded-For IPs hits 429
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/v1/auth/signin')
        .set('X-Forwarded-For', `203.0.113.${10 + i}`)
        .send({ email: 'csrf@routine.dev', password: 'WrongPassword1' });
    }
    const acctBlocked = await request(app)
      .post('/api/v1/auth/signin')
      .set('X-Forwarded-For', '203.0.113.99')
      .send({ email: 'csrf@routine.dev', password: 'WrongPassword1' });
    expect(acctBlocked.status).toBe(429);
    expect(acctBlocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});

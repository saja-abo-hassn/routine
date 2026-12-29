import type {
  AuthUser,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignUpRequest,
} from '@routine/shared';
import type { Mailer } from '../config/mailer.js';
import type {
  PasswordResetTokenRepository,
  RefreshTokenRepository,
  UserRecord,
  UserRepository,
} from '../repositories/auth.repository.js';
import { ApiError } from '../utils/api-error.js';
import {
  generateOpaqueToken,
  generateTokenId,
  hashPassword,
  sha256,
  verifyPassword,
} from '../utils/crypto.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';

export interface AuthServiceConfig {
  webOrigin: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresDays: number;
  passwordResetExpiresMinutes: number;
}

export interface AuthSessionResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface SessionMeta {
  userAgent: string | null;
}

export function toAuthUser(user: UserRecord): AuthUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    username: user.username ?? null,
    bio: user.bio ?? '',
    avatarUrl: user.avatarUrl ?? null,
    preferredLanguage: user.preferredLanguage,
    timezone: user.timezone,
    dailyWaterTargetMl: user.dailyWaterTargetMl,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
  };
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly mailer: Mailer,
    private readonly config: AuthServiceConfig,
  ) {}

  private async issueSession(
    user: UserRecord,
    familyId: string,
    meta: SessionMeta,
  ): Promise<AuthSessionResult> {
    const jti = generateTokenId();
    const accessToken = signAccessToken(
      { sub: user.id, email: user.email },
      this.config.jwtAccessSecret,
      this.config.jwtAccessExpiresIn,
    );
    const refreshToken = signRefreshToken(
      { sub: user.id, familyId, jti },
      this.config.jwtRefreshSecret,
      this.config.jwtRefreshExpiresDays,
    );

    const expiresAt = new Date(
      Date.now() + this.config.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000,
    );

    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      familyId,
      expiresAt,
      userAgent: meta.userAgent,
    });

    return {
      user: toAuthUser(user),
      accessToken,
      refreshToken,
    };
  }

  async signUp(input: SignUpRequest, meta: SessionMeta): Promise<AuthSessionResult> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw ApiError.conflict(
        'An account with this email already exists.',
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.users.create({
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      preferredLanguage: input.preferredLanguage,
      timezone: input.timezone,
    });

    return this.issueSession(user, generateTokenId(), meta);
  }

  async signIn(input: SignInRequest, meta: SessionMeta): Promise<AuthSessionResult> {
    const userWithPassword = await this.users.findByEmailWithPassword(input.email);
    const passwordValid = await verifyPassword(
      input.password,
      userWithPassword?.passwordHash ?? null,
    );

    if (!userWithPassword || !passwordValid) {
      throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const now = new Date();
    await this.users.updateLastLogin(userWithPassword.id, now);
    const updatedUser: UserRecord = {
      ...userWithPassword,
      lastLoginAt: now,
    };

    return this.issueSession(updatedUser, generateTokenId(), meta);
  }

  async refreshSession(
    rawRefreshToken: string | undefined,
    meta: SessionMeta,
  ): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw ApiError.unauthorized('Refresh token is missing.', 'MISSING_REFRESH_TOKEN');
    }

    const claims = verifyRefreshToken(rawRefreshToken, this.config.jwtRefreshSecret);
    const tokenHash = sha256(rawRefreshToken);
    const existingRecord = await this.refreshTokens.findByTokenHash(tokenHash);

    if (!existingRecord) {
      throw ApiError.unauthorized('Refresh token is not recognized.', 'INVALID_REFRESH_TOKEN');
    }

    const now = new Date();
    if (existingRecord.revokedAt !== null) {
      // Reuse of a rotated token indicates theft: revoke the whole token family.
      await this.refreshTokens.revokeFamily(existingRecord.familyId, now);
      throw ApiError.unauthorized(
        'Refresh token reuse detected. Please sign in again.',
        'TOKEN_REUSE_DETECTED',
      );
    }

    if (existingRecord.expiresAt <= now) {
      throw ApiError.unauthorized('Refresh token has expired.', 'REFRESH_TOKEN_EXPIRED');
    }

    const user = await this.users.findById(claims.sub);
    if (!user) {
      throw ApiError.unauthorized('User account no longer exists.', 'UNAUTHORIZED');
    }

    const nextSession = await this.issueSession(user, existingRecord.familyId, meta);
    const nextHash = sha256(nextSession.refreshToken);
    if (this.refreshTokens.consumeForRotation) {
      const consumed = await this.refreshTokens.consumeForRotation(tokenHash, nextHash, now);
      if (!consumed) {
        await this.refreshTokens.revokeFamily(existingRecord.familyId, now);
        throw ApiError.unauthorized(
          'Refresh token reuse detected. Please sign in again.',
          'TOKEN_REUSE_DETECTED',
        );
      }
    } else {
      await this.refreshTokens.markRotated(tokenHash, nextHash, now);
    }
    return nextSession;
  }

  async signOut(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    await this.refreshTokens.revokeByTokenHash(sha256(rawRefreshToken), new Date());
  }

  async forgotPassword(input: ForgotPasswordRequest): Promise<{ message: string }> {
    const genericResponse = {
      message: 'If an account exists for that email, a password reset link has been sent.',
    };

    const user = await this.users.findByEmail(input.email);
    if (!user) {
      return genericResponse;
    }

    const now = new Date();
    await this.resetTokens.invalidateUnusedForUser(user.id, now);

    const rawToken = generateOpaqueToken(32);
    const expiresAt = new Date(
      now.getTime() + this.config.passwordResetExpiresMinutes * 60 * 1000,
    );

    await this.resetTokens.create({
      userId: user.id,
      tokenHash: sha256(rawToken),
      expiresAt,
    });

    const resetUrl = new URL('/reset-password', this.config.webOrigin);
    resetUrl.searchParams.set('token', rawToken);

    await this.mailer.sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl: resetUrl.toString(),
      language: user.preferredLanguage,
      expiresInMinutes: this.config.passwordResetExpiresMinutes,
    });

    return genericResponse;
  }

  async resetPassword(input: ResetPasswordRequest): Promise<{ message: string }> {
    const now = new Date();
    const tokenHash = sha256(input.token);
    const tokenRecord = this.resetTokens.consumeValidByTokenHash
      ? await this.resetTokens.consumeValidByTokenHash(tokenHash, now)
      : await this.resetTokens.findValidByTokenHash(tokenHash, now);

    if (!tokenRecord) {
      throw ApiError.badRequest(
        'This password reset link is invalid or has expired.',
        undefined,
        'INVALID_RESET_TOKEN',
      );
    }

    const nextHash = await hashPassword(input.password);
    await this.users.updatePasswordHash(tokenRecord.userId, nextHash);
    if (!this.resetTokens.consumeValidByTokenHash) {
      await this.resetTokens.markUsed(tokenRecord.id, now);
    }
    await this.refreshTokens.revokeAllForUser(tokenRecord.userId, now);

    return {
      message: 'Password has been reset successfully.',
    };
  }
}

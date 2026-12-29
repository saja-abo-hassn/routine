import jwt, { type SignOptions } from 'jsonwebtoken';
import { ApiError } from './api-error.js';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  type: 'access';
}

export interface RefreshTokenClaims {
  sub: string;
  familyId: string;
  jti: string;
  type: 'refresh';
}

export function signAccessToken(
  payload: { sub: string; email: string },
  secret: string,
  expiresIn: string,
): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: expiresIn as NonNullable<SignOptions['expiresIn']>,
    issuer: 'routine-api',
    audience: 'routine-web',
  };
  return jwt.sign({ ...payload, type: 'access' }, secret, options);
}

export function verifyAccessToken(token: string, secret: string): AccessTokenClaims {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: 'routine-api',
      audience: 'routine-web',
    });
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.type !== 'access' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string'
    ) {
      throw ApiError.unauthorized('Invalid access token.', 'INVALID_ACCESS_TOKEN');
    }
    return { sub: decoded.sub, email: decoded.email, type: 'access' };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.unauthorized('Invalid or expired access token.', 'INVALID_ACCESS_TOKEN');
  }
}

export function signRefreshToken(
  payload: { sub: string; familyId: string; jti: string },
  secret: string,
  expiresInDays: number,
): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: `${expiresInDays}d` as NonNullable<SignOptions['expiresIn']>,
    issuer: 'routine-api',
    audience: 'routine-refresh',
  };
  return jwt.sign({ ...payload, type: 'refresh' }, secret, options);
}

export function verifyRefreshToken(token: string, secret: string): RefreshTokenClaims {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: 'routine-api',
      audience: 'routine-refresh',
    });
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.type !== 'refresh' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.familyId !== 'string' ||
      typeof decoded.jti !== 'string'
    ) {
      throw ApiError.unauthorized('Invalid refresh token.', 'INVALID_REFRESH_TOKEN');
    }
    return {
      sub: decoded.sub,
      familyId: decoded.familyId,
      jti: decoded.jti,
      type: 'refresh',
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.unauthorized('Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN');
  }
}

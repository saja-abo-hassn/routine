import type { RequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';
import { verifyAccessToken } from '../utils/jwt.js';

export function createAuthenticateMiddleware(accessSecret: string): RequestHandler {
  return (request, _response, next) => {
    const authorization = request.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
      next(ApiError.unauthorized('Missing or invalid authorization header.', 'UNAUTHORIZED'));
      return;
    }

    const token = authorization.slice('Bearer '.length).trim();
    if (!token) {
      next(ApiError.unauthorized('Missing bearer token.', 'UNAUTHORIZED'));
      return;
    }

    try {
      const claims = verifyAccessToken(token, accessSecret);
      request.auth = {
        userId: claims.sub,
        email: claims.email,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

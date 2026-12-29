import type { RequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';

export const CSRF_HEADER_NAME = 'x-requested-with';
export const CSRF_HEADER_VALUE = 'RoutineWeb';

function normalizeOrigin(raw: string): string | null {
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/**
 * Defense-in-depth CSRF protection for cookie-authenticated endpoints
 * (`/api/v1/auth/refresh`, `/api/v1/auth/signout`).
 *
 * Enforces:
 * 1. Custom non-simple header (`X-Requested-With: RoutineWeb`) which HTML forms
 *    and simple cross-site requests cannot attach without a CORS preflight.
 * 2. Strict `Origin` / `Referer` / `Sec-Fetch-Site` verification against allowed web origins.
 */
export function createCookieCsrfGuard(webOrigin: string | string[]): RequestHandler {
  const rawList = Array.isArray(webOrigin) ? webOrigin : [webOrigin];
  const allowedOrigins = new Set(
    rawList.map(normalizeOrigin).filter((item): item is string => Boolean(item)),
  );

  return (request, _response, next) => {
    const customHeader = request.get(CSRF_HEADER_NAME);
    if (customHeader !== CSRF_HEADER_VALUE) {
      next(ApiError.forbidden('Missing or invalid anti-CSRF header.', 'CSRF_BLOCKED'));
      return;
    }

    const originHeader = request.get('origin');
    if (originHeader !== undefined) {
      const normalized = originHeader === 'null' ? null : normalizeOrigin(originHeader);
      if (!normalized || !allowedOrigins.has(normalized)) {
        next(ApiError.forbidden('Cross-origin cookie request blocked.', 'CSRF_BLOCKED'));
        return;
      }
    } else {
      const refererHeader = request.get('referer');
      if (refererHeader !== undefined) {
        const refOrigin = normalizeOrigin(refererHeader);
        if (!refOrigin || !allowedOrigins.has(refOrigin)) {
          next(ApiError.forbidden('Untrusted referer on cookie request.', 'CSRF_BLOCKED'));
          return;
        }
      }
    }

    const secFetchSite = request.get('sec-fetch-site');
    if (secFetchSite === 'cross-site') {
      const normalized = originHeader ? normalizeOrigin(originHeader) : null;
      if (!normalized || !allowedOrigins.has(normalized)) {
        next(ApiError.forbidden('Cross-site fetch blocked.', 'CSRF_BLOCKED'));
        return;
      }
    }

    next();
  };
}

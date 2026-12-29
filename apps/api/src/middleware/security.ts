import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import type { RequestHandler } from 'express';

export function createSecurityMiddleware(webOrigin: string | string[]): RequestHandler[] {
  const allowedOrigins = Array.isArray(webOrigin) ? webOrigin : [webOrigin];
  const originConfig = allowedOrigins.length === 1 ? allowedOrigins[0]! : allowedOrigins;

  return [
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
        },
      },
      frameguard: { action: 'deny' },
      hsts: {
        maxAge: 63_072_000,
        includeSubDomains: true,
        preload: true,
      },
      noSniff: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
    cors({
      origin: originConfig,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }),
    cookieParser(),
  ];
}

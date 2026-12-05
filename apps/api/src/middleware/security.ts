import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import type { RequestHandler } from 'express';

export function createSecurityMiddleware(webOrigin: string): RequestHandler[] {
  return [
    helmet(),
    cors({
      origin: webOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
    cookieParser(),
  ];
}

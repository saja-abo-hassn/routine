declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string;
      };
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};

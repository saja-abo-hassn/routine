import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validateRequest(schemas: ValidationSchemas): RequestHandler {
  return (request, _response, next) => {
    try {
      const validated: NonNullable<typeof request.validated> = {};

      if (schemas.body) {
        const parsedBody = schemas.body.parse(request.body);
        request.body = parsedBody;
        validated.body = parsedBody;
      }

      if (schemas.query) {
        validated.query = schemas.query.parse(request.query);
      }

      if (schemas.params) {
        validated.params = schemas.params.parse(request.params);
      }

      request.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}

import type { NextFunction, Request, Response } from 'express';
import type { AnyZodObject } from 'zod';

type Schemas = { body?: AnyZodObject; query?: AnyZodObject; params?: AnyZodObject };

/** Validates and replaces req.body / req.query / req.params with parsed (coerced) values. */
export const validate =
  (schemas: Schemas) => (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) {
        const q = schemas.query.parse(req.query);
        Object.defineProperty(req, 'query', { value: q, writable: true });
      }
      if (schemas.params) req.params = schemas.params.parse(req.params);
      next();
    } catch (err) {
      next(err);
    }
  };

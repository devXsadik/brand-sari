import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { MulterError } from 'multer';
import { ApiError } from '../utils/ApiError';
import { isProd } from '../config/env';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Validation failed';
    // keyed by dotted path so nested fields (customer.phone) map straight onto form inputs
    const fields: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_';
      (fields[key] ??= []).push(issue.message);
    }
    details = fields;
  } else if (err instanceof MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large (60 MB max)' : 'Upload failed: send one file in the "file" field';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      status = 409;
      const fields = ([] as string[]).concat((err.meta?.target as string[] | string | undefined) ?? []);
      message = fields.length ? `That ${fields.join(', ')} is already used` : 'Resource already exists';
      if (fields.length) details = Object.fromEntries(fields.map((f) => [f, ['Already used']]));
    } else if (err.code === 'P2034') {
      status = 409;
      message = 'Someone else just ordered the same piece. Please try again.';
    } else if (err.code === 'P2025') {
      status = 404;
      message = 'Resource not found';
    }
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    success: false,
    data: null,
    message,
    ...(details ? { details } : {}),
    ...(!isProd && status >= 500 && err instanceof Error ? { stack: err.stack } : {}),
  });
}

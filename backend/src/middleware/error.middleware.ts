import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { ApiResponse } from '../types';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[ErrorMiddleware]', err);

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const fields = (err.meta?.target as string[]) ?? [];
      const response: ApiResponse<null> = {
        success: false,
        error: `Duplicate entry: ${fields.join(', ')} already exists.`,
      };
      res.status(409).json(response);
      return;
    }

    if (err.code === 'P2025') {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Record not found.',
      };
      res.status(404).json(response);
      return;
    }

    if (err.code === 'P2003') {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Foreign key constraint failed. Related record not found.',
      };
      res.status(400).json(response);
      return;
    }

    const response: ApiResponse<null> = {
      success: false,
      error: `Database error: ${err.message}`,
    };
    res.status(400).json(response);
    return;
  }

  // Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    const response: ApiResponse<null> = {
      success: false,
      error: 'Invalid data provided to database operation.',
    };
    res.status(400).json(response);
    return;
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    const fieldErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    res.status(400).json({
      success: false,
      error: 'Validation failed.',
      details: fieldErrors,
    });
    return;
  }

  // JWT errors
  if (err instanceof jwt.TokenExpiredError) {
    const response: ApiResponse<null> = {
      success: false,
      error: 'Token has expired.',
    };
    res.status(401).json(response);
    return;
  }

  if (err instanceof jwt.JsonWebTokenError) {
    const response: ApiResponse<null> = {
      success: false,
      error: 'Invalid token.',
    };
    res.status(401).json(response);
    return;
  }

  // Generic HTTP errors with a statusCode property
  if (err instanceof Error && 'statusCode' in err) {
    const httpErr = err as Error & { statusCode: number };
    res.status(httpErr.statusCode).json({
      success: false,
      error: httpErr.message,
    });
    return;
  }

  // Generic 500
  const message =
    err instanceof Error ? err.message : 'An unexpected error occurred.';

  res.status(500).json({
    success: false,
    error:
      process.env.NODE_ENV === 'production'
        ? 'Internal server error.'
        : message,
  });
}

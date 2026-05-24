import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JwtPayload, ApiResponse } from '../types';

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const response: ApiResponse<null> = {
      success: false,
      error: 'No token provided. Authorization header missing or malformed.',
    };
    res.status(401).json(response);
    return;
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    const response: ApiResponse<null> = {
      success: false,
      error: 'Server configuration error: JWT secret not set.',
    };
    res.status(500).json(response);
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Token has expired. Please log in again.',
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

    next(err);
  }
}

export function authorize(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Authentication required.',
      };
      res.status(401).json(response);
      return;
    }

    if (!roles.includes(req.user.role)) {
      const response: ApiResponse<null> = {
        success: false,
        error: `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}.`,
      };
      res.status(403).json(response);
      return;
    }

    next();
  };
}

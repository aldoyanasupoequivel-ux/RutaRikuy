import bcrypt from 'bcryptjs';
import type { RequestHandler } from 'express';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';

import { env } from '../config/env';
import { AppError } from './errors';

export type Role = 'ADMIN' | 'DRIVER';

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
};

type TokenPayload = JwtPayload & {
  username?: string;
  role?: Role;
  name?: string;
};

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(user: AuthUser) {
  return jwt.sign(
    {
      username: user.username,
      name: user.name,
      role: user.role,
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    },
  );
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;

    if (!payload.sub || !payload.username || !payload.role || !payload.name) {
      return null;
    }

    if (payload.role !== 'ADMIN' && payload.role !== 'DRIVER') {
      return null;
    }

    return {
      id: payload.sub,
      username: payload.username,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión.'));
    return;
  }

  const user = verifyToken(token);

  if (!user) {
    next(new AppError(401, 'TOKEN_INVALIDO', 'La sesión no es válida o expiró.'));
    return;
  }

  req.auth = user;
  next();
};

export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión.'));
      return;
    }

    if (!roles.includes(req.auth.role)) {
      next(new AppError(403, 'SIN_PERMISO', 'No tienes permiso para esta acción.'));
      return;
    }

    next();
  };
}

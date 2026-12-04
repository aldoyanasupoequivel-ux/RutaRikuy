import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';

import { pool } from '../db/pool';
import { comparePassword, requireAuth, signToken, type AuthUser, type Role } from '../lib/auth';
import { AppError } from '../lib/errors';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'DEMASIADOS_INTENTOS',
      message: 'Demasiados intentos de inicio de sesión. Espera unos minutos.',
    },
  },
});

const loginSchema = z.object({
  username: z.string().trim().min(3).max(60),
  password: z.string().min(4).max(200),
});

type LoginRow = {
  id: string;
  username: string;
  password_hash: string;
  name: string;
  role: Role;
};

authRouter.post('/login', loginLimiter, async (req, res) => {
  const data = loginSchema.parse(req.body);

  const result = await pool.query<LoginRow>(
    `SELECT id, username, password_hash, name, role
     FROM users
     WHERE username = $1 AND is_active = true`,
    [data.username.toLowerCase()],
  );

  const row = result.rows[0];

  if (!row) {
    throw new AppError(401, 'CREDENCIALES_INVALIDAS', 'Usuario o contraseña incorrectos.');
  }

  const valid = await comparePassword(data.password, row.password_hash);

  if (!valid) {
    throw new AppError(401, 'CREDENCIALES_INVALIDAS', 'Usuario o contraseña incorrectos.');
  }

  const user: AuthUser = {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
  };

  res.json({
    token: signToken(user),
    user,
  });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.auth });
});

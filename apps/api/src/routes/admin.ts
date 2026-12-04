import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db/pool';
import { requireAuth, requireRole } from '../lib/auth';
import { rethrowDbError } from '../lib/db-errors';
import { AppError } from '../lib/errors';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('ADMIN'));

const uuidSchema = z.string().uuid();

const unitSchema = z.object({
  code: z.string().trim().min(1).max(30),
  plate: z.string().trim().min(1).max(20),
  routeId: z.string().uuid().nullable().optional(),
  driverId: z.string().uuid().nullable().optional(),
});

const unitPatchSchema = z.object({
  code: z.string().trim().min(1).max(30).optional(),
  plate: z.string().trim().min(1).max(20).optional(),
  routeId: z.string().uuid().nullable().optional(),
  driverId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});

const routeSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(3).max(120),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Usa un color hexadecimal, por ejemplo #F58220.')
    .default('#F58220'),
  description: z.string().trim().max(500).optional(),
});

const routePatchSchema = z.object({
  name: z.string().trim().min(3).max(120).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

const stopSchema = z.object({
  routeId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().max(30).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  sequence: z.number().int().positive().optional(),
});

const stopPatchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  code: z.string().trim().max(30).nullable().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  sequence: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

adminRouter.get('/overview', async (_req, res) => {
  const result = await pool.query<{
    units: number;
    routes: number;
    active_trips: number;
    new_feedback: number;
  }>(
    `SELECT
       (SELECT COUNT(*)::int FROM units WHERE is_active = true) AS units,
       (SELECT COUNT(*)::int FROM routes WHERE is_active = true) AS routes,
       (SELECT COUNT(*)::int FROM trips WHERE status = 'ACTIVE') AS active_trips,
       (SELECT COUNT(*)::int FROM feedback WHERE status = 'NEW') AS new_feedback`,
  );

  res.json(result.rows[0]);
});

adminRouter.get('/units', async (_req, res) => {
  const result = await pool.query(
    `SELECT
       u.id, u.code, u.plate, u.is_active AS "isActive",
       u.route_id AS "routeId", r.name AS "routeName", r.code AS "routeCode",
       u.driver_id AS "driverId", d.name AS "driverName"
     FROM units u
     LEFT JOIN routes r ON r.id = u.route_id
     LEFT JOIN users d ON d.id = u.driver_id
     ORDER BY u.code ASC`,
  );

  res.json({ units: result.rows });
});

adminRouter.post('/units', async (req, res) => {
  const data = unitSchema.parse(req.body);

  try {
    const result = await pool.query(
      `INSERT INTO units (code, plate, route_id, driver_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, code, plate, route_id AS "routeId", driver_id AS "driverId",
                 is_active AS "isActive"`,
      [data.code, data.plate, data.routeId ?? null, data.driverId ?? null],
    );

    res.status(201).json({ unit: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.patch('/units/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  const data = unitPatchSchema.parse(req.body);

  const fields: string[] = [];
  const values: unknown[] = [];

  if (data.code !== undefined) {
    values.push(data.code);
    fields.push(`code = $${values.length}`);
  }
  if (data.plate !== undefined) {
    values.push(data.plate);
    fields.push(`plate = $${values.length}`);
  }
  if (data.routeId !== undefined) {
    values.push(data.routeId);
    fields.push(`route_id = $${values.length}`);
  }
  if (data.driverId !== undefined) {
    values.push(data.driverId);
    fields.push(`driver_id = $${values.length}`);
  }
  if (data.isActive !== undefined) {
    values.push(data.isActive);
    fields.push(`is_active = $${values.length}`);
  }

  if (fields.length === 0) {
    throw new AppError(400, 'SIN_CAMBIOS', 'No se enviaron cambios.');
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE units SET ${fields.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, code, plate, route_id AS "routeId", driver_id AS "driverId",
                 is_active AS "isActive"`,
      values,
    );

    if (!result.rows[0]) {
      throw new AppError(404, 'UNIDAD_NO_ENCONTRADA', 'La unidad no existe.');
    }

    res.json({ unit: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.delete('/units/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);

  try {
    const result = await pool.query('DELETE FROM units WHERE id = $1 RETURNING id', [id]);

    if (!result.rows[0]) {
      throw new AppError(404, 'UNIDAD_NO_ENCONTRADA', 'La unidad no existe.');
    }

    res.json({ ok: true });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.get('/drivers', async (_req, res) => {
  const result = await pool.query(
    `SELECT id, username, name
     FROM users
     WHERE role = 'DRIVER' AND is_active = true
     ORDER BY name ASC`,
  );

  res.json({ drivers: result.rows });
});

adminRouter.get('/routes', async (_req, res) => {
  const result = await pool.query(
    `SELECT r.id, r.code, r.name, r.color, r.description, r.path, r.is_active AS "isActive",
            COUNT(s.id)::int AS "stopCount"
     FROM routes r
     LEFT JOIN stops s ON s.route_id = r.id AND s.is_active = true
     GROUP BY r.id
     ORDER BY r.code ASC`,
  );

  res.json({ routes: result.rows });
});

adminRouter.post('/routes', async (req, res) => {
  const data = routeSchema.parse(req.body);

  try {
    const result = await pool.query(
      `INSERT INTO routes (code, name, color, description, path)
       VALUES ($1, $2, $3, $4, '[]'::jsonb)
       RETURNING id, code, name, color, description, path, is_active AS "isActive"`,
      [data.code, data.name, data.color, data.description ?? null],
    );

    res.status(201).json({ route: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.patch('/routes/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  const data = routePatchSchema.parse(req.body);

  const fields: string[] = [];
  const values: unknown[] = [];

  if (data.name !== undefined) {
    values.push(data.name);
    fields.push(`name = $${values.length}`);
  }
  if (data.color !== undefined) {
    values.push(data.color);
    fields.push(`color = $${values.length}`);
  }
  if (data.description !== undefined) {
    values.push(data.description);
    fields.push(`description = $${values.length}`);
  }
  if (data.isActive !== undefined) {
    values.push(data.isActive);
    fields.push(`is_active = $${values.length}`);
  }

  if (fields.length === 0) {
    throw new AppError(400, 'SIN_CAMBIOS', 'No se enviaron cambios.');
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE routes SET ${fields.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, code, name, color, description, path, is_active AS "isActive"`,
      values,
    );

    if (!result.rows[0]) {
      throw new AppError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
    }

    res.json({ route: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.put('/routes/:id/path', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  const { path } = z
    .object({
      path: z
        .array(z.tuple([z.number(), z.number()]))
        .min(2, 'Agrega al menos dos puntos.')
        .max(500),
    })
    .parse(req.body);

  const result = await pool.query(
    `UPDATE routes SET path = $1::jsonb WHERE id = $2
     RETURNING id, code, name, color, path`,
    [JSON.stringify(path), id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
  }

  res.json({ route: result.rows[0] });
});

adminRouter.delete('/routes/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);

  try {
    const result = await pool.query('DELETE FROM routes WHERE id = $1 RETURNING id', [id]);

    if (!result.rows[0]) {
      throw new AppError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
    }

    res.json({ ok: true });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.get('/stops', async (req, res) => {
  const routeId = req.query.routeId ? uuidSchema.parse(req.query.routeId) : null;

  const result = await pool.query(
    `SELECT s.id, s.route_id AS "routeId", s.name, s.code, s.latitude, s.longitude,
            s.sequence, s.is_active AS "isActive"
     FROM stops s
     WHERE ($1::uuid IS NULL OR s.route_id = $1)
     ORDER BY s.route_id ASC, s.sequence ASC`,
    [routeId],
  );

  res.json({ stops: result.rows });
});

adminRouter.post('/stops', async (req, res) => {
  const data = stopSchema.parse(req.body);

  try {
    const result = await pool.query(
      `INSERT INTO stops (route_id, name, code, latitude, longitude, sequence)
       VALUES ($1, $2, $3, $4, $5,
         COALESCE($6, (SELECT COALESCE(MAX(sequence), 0) + 1 FROM stops WHERE route_id = $1)))
       RETURNING id, route_id AS "routeId", name, code, latitude, longitude,
                 sequence, is_active AS "isActive"`,
      [
        data.routeId,
        data.name,
        data.code ?? null,
        data.latitude,
        data.longitude,
        data.sequence ?? null,
      ],
    );

    res.status(201).json({ stop: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.patch('/stops/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  const data = stopPatchSchema.parse(req.body);

  const fields: string[] = [];
  const values: unknown[] = [];

  if (data.name !== undefined) {
    values.push(data.name);
    fields.push(`name = $${values.length}`);
  }
  if (data.code !== undefined) {
    values.push(data.code);
    fields.push(`code = $${values.length}`);
  }
  if (data.latitude !== undefined) {
    values.push(data.latitude);
    fields.push(`latitude = $${values.length}`);
  }
  if (data.longitude !== undefined) {
    values.push(data.longitude);
    fields.push(`longitude = $${values.length}`);
  }
  if (data.sequence !== undefined) {
    values.push(data.sequence);
    fields.push(`sequence = $${values.length}`);
  }
  if (data.isActive !== undefined) {
    values.push(data.isActive);
    fields.push(`is_active = $${values.length}`);
  }

  if (fields.length === 0) {
    throw new AppError(400, 'SIN_CAMBIOS', 'No se enviaron cambios.');
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE stops SET ${fields.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, route_id AS "routeId", name, code, latitude, longitude,
                 sequence, is_active AS "isActive"`,
      values,
    );

    if (!result.rows[0]) {
      throw new AppError(404, 'PARADERO_NO_ENCONTRADO', 'El paradero no existe.');
    }

    res.json({ stop: result.rows[0] });
  } catch (error) {
    rethrowDbError(error);
  }
});

adminRouter.delete('/stops/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);

  const result = await pool.query('DELETE FROM stops WHERE id = $1 RETURNING id', [id]);

  if (!result.rows[0]) {
    throw new AppError(404, 'PARADERO_NO_ENCONTRADO', 'El paradero no existe.');
  }

  res.json({ ok: true });
});

adminRouter.get('/feedback', async (_req, res) => {
  const result = await pool.query(
    `SELECT id, category, message, contact, status, created_at AS "createdAt"
     FROM feedback
     ORDER BY created_at DESC
     LIMIT 100`,
  );

  res.json({ feedback: result.rows });
});

adminRouter.patch('/feedback/:id', async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  const { status } = z.object({ status: z.enum(['NEW', 'REVIEWED']) }).parse(req.body);

  const result = await pool.query(
    `UPDATE feedback SET status = $1 WHERE id = $2
     RETURNING id, category, message, contact, status, created_at AS "createdAt"`,
    [status, id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, 'OPINION_NO_ENCONTRADA', 'La opinión no existe.');
  }

  res.json({ feedback: result.rows[0] });
});

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';

import { pool } from '../db/pool';

export const publicRouter = Router();

type RouteRow = {
  id: string;
  code: string;
  name: string;
  color: string;
  description: string | null;
  path: unknown;
  is_active: boolean;
};

type StopRow = {
  id: string;
  route_id: string;
  name: string;
  code: string | null;
  latitude: number;
  longitude: number;
  sequence: number;
};

type ActiveUnitRow = {
  trip_id: string;
  unit_id: string;
  code: string;
  plate: string;
  route_id: string;
  route_name: string;
  route_color: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  last_ping_at: Date;
};

const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'DEMASIADAS_OPINIONES',
      message: 'Enviaste demasiadas opiniones. Intenta más tarde.',
    },
  },
});

const feedbackSchema = z.object({
  category: z.enum(['SUGERENCIA', 'PROBLEMA', 'FELICITACION']).default('SUGERENCIA'),
  message: z.string().trim().min(5, 'Escribe al menos 5 caracteres.').max(1000),
  contact: z.string().trim().max(200).optional().or(z.literal('')),
});

publicRouter.get('/routes', async (_req, res) => {
  const routesResult = await pool.query<RouteRow>(
    `SELECT id, code, name, color, description, path, is_active
     FROM routes
     WHERE is_active = true
     ORDER BY code ASC`,
  );

  const stopsResult = await pool.query<StopRow>(
    `SELECT id, route_id, name, code, latitude, longitude, sequence
     FROM stops
     WHERE is_active = true
     ORDER BY route_id ASC, sequence ASC`,
  );

  const stopsByRoute = new Map<string, StopRow[]>();

  for (const stop of stopsResult.rows) {
    const list = stopsByRoute.get(stop.route_id) ?? [];
    list.push(stop);
    stopsByRoute.set(stop.route_id, list);
  }

  res.json({
    routes: routesResult.rows.map((route) => ({
      id: route.id,
      code: route.code,
      name: route.name,
      color: route.color,
      description: route.description,
      path: route.path,
      stops: (stopsByRoute.get(route.id) ?? []).map((stop) => ({
        id: stop.id,
        name: stop.name,
        code: stop.code,
        latitude: stop.latitude,
        longitude: stop.longitude,
        sequence: stop.sequence,
      })),
    })),
  });
});

publicRouter.get('/units/active', async (_req, res) => {
  const result = await pool.query<ActiveUnitRow>(
    `SELECT
       t.id AS trip_id,
       u.id AS unit_id,
       u.code,
       u.plate,
       r.id AS route_id,
       r.name AS route_name,
       r.color AS route_color,
       t.last_lat AS latitude,
       t.last_lng AS longitude,
       t.last_accuracy AS accuracy,
       t.last_speed AS speed,
       t.last_heading AS heading,
       t.last_ping_at
     FROM trips t
     JOIN units u ON u.id = t.unit_id
     JOIN routes r ON r.id = t.route_id
     WHERE t.status = 'ACTIVE'
       AND t.last_lat IS NOT NULL
       AND t.last_lng IS NOT NULL
       AND t.last_ping_at > now() - interval '30 seconds'
     ORDER BY u.code ASC`,
  );

  res.json({
    units: result.rows.map((unit) => ({
      tripId: unit.trip_id,
      unitId: unit.unit_id,
      code: unit.code,
      plate: unit.plate,
      routeId: unit.route_id,
      routeName: unit.route_name,
      routeColor: unit.route_color,
      latitude: unit.latitude,
      longitude: unit.longitude,
      accuracy: unit.accuracy,
      speed: unit.speed,
      heading: unit.heading,
      lastPingAt: unit.last_ping_at,
    })),
  });
});

publicRouter.post('/feedback', feedbackLimiter, async (req, res) => {
  const data = feedbackSchema.parse(req.body);

  await pool.query(
    `INSERT INTO feedback (category, message, contact, status)
     VALUES ($1, $2, $3, 'NEW')`,
    [data.category, data.message, data.contact ? data.contact : null],
  );

  res.status(201).json({ ok: true });
});

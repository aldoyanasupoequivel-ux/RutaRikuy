import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db/pool';
import { requireAuth, requireRole } from '../lib/auth';
import { rethrowDbError } from '../lib/db-errors';
import { AppError } from '../lib/errors';
import { broadcastUnitOffline } from '../realtime/socket';

export const driverRouter = Router();

driverRouter.use(requireAuth, requireRole('DRIVER'));

type AssignmentRow = {
  id: string;
  code: string;
  plate: string;
  route_id: string;
  route_code: string;
  route_name: string;
  route_color: string;
  route_path: unknown;
};

type TripRow = {
  id: string;
  unit_id: string;
  route_id: string;
  status: 'ACTIVE' | 'ENDED';
  started_at: Date;
  ended_at: Date | null;
  last_lat: number | null;
  last_lng: number | null;
  last_accuracy: number | null;
  last_speed: number | null;
  last_heading: number | null;
  last_ping_at: Date | null;
};

const startTripSchema = z.object({
  unitId: z.string().uuid(),
});

driverRouter.get('/assignment', async (req, res) => {
  const result = await pool.query<AssignmentRow>(
    `SELECT
       u.id,
       u.code,
       u.plate,
       r.id AS route_id,
       r.code AS route_code,
       r.name AS route_name,
       r.color AS route_color,
       r.path AS route_path
     FROM units u
     JOIN routes r ON r.id = u.route_id
     WHERE u.driver_id = $1 AND u.is_active = true AND r.is_active = true
     ORDER BY u.code ASC`,
    [req.auth?.id],
  );

  res.json({
    units: result.rows.map((unit) => ({
      id: unit.id,
      code: unit.code,
      plate: unit.plate,
      route: {
        id: unit.route_id,
        code: unit.route_code,
        name: unit.route_name,
        color: unit.route_color,
        path: unit.route_path,
      },
    })),
  });
});

driverRouter.get('/trips/current', async (req, res) => {
  const result = await pool.query<TripRow>(
    `SELECT id, unit_id, route_id, status, started_at, ended_at,
            last_lat, last_lng, last_accuracy, last_speed, last_heading, last_ping_at
     FROM trips
     WHERE driver_id = $1 AND status = 'ACTIVE'
     ORDER BY started_at DESC
     LIMIT 1`,
    [req.auth?.id],
  );

  res.json({ trip: result.rows[0] ?? null });
});

driverRouter.post('/trips/start', async (req, res) => {
  const data = startTripSchema.parse(req.body);

  try {
    const result = await pool.query<TripRow>(
      `INSERT INTO trips (unit_id, driver_id, route_id)
       SELECT u.id, $1, u.route_id
       FROM units u
       JOIN routes r ON r.id = u.route_id
       WHERE u.id = $2
         AND u.driver_id = $1
         AND u.is_active = true
         AND r.is_active = true
       RETURNING id, unit_id, route_id, status, started_at, ended_at,
                 last_lat, last_lng, last_accuracy, last_speed, last_heading, last_ping_at`,
      [req.auth?.id, data.unitId],
    );

    const trip = result.rows[0];

    if (!trip) {
      throw new AppError(
        404,
        'UNIDAD_NO_DISPONIBLE',
        'La unidad no está asignada a tu usuario o no está activa.',
      );
    }

    res.status(201).json({ trip });
  } catch (error) {
    rethrowDbError(error);
  }
});

driverRouter.post('/trips/:id/end', async (req, res) => {
  const tripId = z.string().uuid().parse(req.params.id);

  const result = await pool.query<{
    id: string;
    unit_id: string;
    route_id: string;
    last_ping_at: Date | null;
  }>(
    `UPDATE trips
     SET status = 'ENDED', ended_at = now()
     WHERE id = $1 AND driver_id = $2 AND status = 'ACTIVE'
     RETURNING id, unit_id, route_id, last_ping_at`,
    [tripId, req.auth?.id],
  );

  const trip = result.rows[0];

  if (!trip) {
    throw new AppError(404, 'RECORRIDO_NO_ACTIVO', 'No hay un recorrido activo con ese id.');
  }

  broadcastUnitOffline(trip.id, trip.unit_id, trip.route_id, trip.last_ping_at);

  res.json({ ok: true });
});

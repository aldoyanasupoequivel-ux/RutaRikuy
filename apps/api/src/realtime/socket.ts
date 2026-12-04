import type { Server as HttpServer } from 'node:http';

import { Server, type Socket } from 'socket.io';
import { z } from 'zod';

import { pool } from '../db/pool';
import { verifyToken, type AuthUser } from '../lib/auth';
import { logger } from '../lib/logger';

let ioInstance: Server | null = null;
let staleTimer: NodeJS.Timeout | null = null;

const staleTrips = new Set<string>();

const locationSchema = z.object({
  tripId: z.string().uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().nullable().optional(),
  speed: z.number().nullable().optional(),
  heading: z.number().nullable().optional(),
  recordedAt: z.string().optional(),
});

type TripRow = {
  id: string;
  unit_id: string;
  route_id: string;
};

type UnitInfoRow = {
  code: string;
  plate: string;
  route_name: string;
  route_color: string;
};

export function initRealtime(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance = io;

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      socket.data.auth = null;
      next();
      return;
    }

    const user = verifyToken(String(token));

    if (!user) {
      next(new Error('Sesión inválida.'));
      return;
    }

    socket.data.auth = user;
    next();
  });

  io.on('connection', (socket) => {
    socket.join('live');

    socket.on('driver:location', async (payload: unknown, ack?: (response: unknown) => void) => {
      const auth = socket.data.auth as AuthUser | null;

      if (!auth || auth.role !== 'DRIVER') {
        ack?.({ ok: false, error: 'Solo un conductor autenticado puede enviar ubicación.' });
        return;
      }

      try {
        const data = locationSchema.parse(payload);

        const tripResult = await pool.query<TripRow>(
          `SELECT id, unit_id, route_id
           FROM trips
           WHERE id = $1 AND driver_id = $2 AND status = 'ACTIVE'`,
          [data.tripId, auth.id],
        );

        const trip = tripResult.rows[0];

        if (!trip) {
          ack?.({ ok: false, error: 'El recorrido no está activo.' });
          return;
        }

        await pool.query(
          `UPDATE trips
           SET last_lat = $2, last_lng = $3, last_accuracy = $4,
               last_speed = $5, last_heading = $6, last_ping_at = now()
           WHERE id = $1`,
          [
            trip.id,
            data.latitude,
            data.longitude,
            data.accuracy ?? null,
            data.speed ?? null,
            data.heading ?? null,
          ],
        );

        staleTrips.delete(trip.id);

        const unitResult = await pool.query<UnitInfoRow>(
          `SELECT u.code, u.plate, r.name AS route_name, r.color AS route_color
           FROM units u
           JOIN routes r ON r.id = u.route_id
           WHERE u.id = $1`,
          [trip.unit_id],
        );

        const unit = unitResult.rows[0];

        if (!unit) {
          ack?.({ ok: false, error: 'La unidad no existe.' });
          return;
        }

        const update = {
          tripId: trip.id,
          unitId: trip.unit_id,
          routeId: trip.route_id,
          routeName: unit.route_name,
          routeColor: unit.route_color,
          code: unit.code,
          plate: unit.plate,
          latitude: data.latitude,
          longitude: data.longitude,
          accuracy: data.accuracy ?? null,
          speed: data.speed ?? null,
          heading: data.heading ?? null,
          lastPingAt: new Date().toISOString(),
        };

        io.to('live').emit('unit:update', update);
        ack?.({ ok: true, serverTime: update.lastPingAt });
      } catch (error) {
        logger.warn({ err: error, userId: auth.id }, 'Ping rechazado');
        ack?.({
          ok: false,
          error: error instanceof Error ? error.message : 'No se pudo procesar la ubicación.',
        });
      }
    });
  });

  staleTimer = setInterval(() => {
    void checkStaleTrips(io);
  }, 5000);

  staleTimer.unref();

  return io;
}

async function checkStaleTrips(io: Server) {
  try {
    const result = await pool.query<{
      id: string;
      unit_id: string;
      route_id: string;
      last_ping_at: Date | null;
      started_at: Date;
    }>(
      `SELECT id, unit_id, route_id, last_ping_at, started_at
       FROM trips
       WHERE status = 'ACTIVE'
         AND COALESCE(last_ping_at, started_at) < now() - interval '30 seconds'`,
    );

    for (const trip of result.rows) {
      if (staleTrips.has(trip.id)) continue;

      staleTrips.add(trip.id);
      io.to('live').emit('unit:offline', {
        tripId: trip.id,
        unitId: trip.unit_id,
        routeId: trip.route_id,
        lastPingAt: trip.last_ping_at,
      });
    }
  } catch (error) {
    logger.warn({ err: error }, 'No se pudo revisar recorridos sin señal');
  }
}

export function broadcastUnitOffline(
  tripId: string,
  unitId: string,
  routeId: string,
  lastPingAt: Date | null,
) {
  staleTrips.delete(tripId);
  ioInstance?.to('live').emit('unit:offline', {
    tripId,
    unitId,
    routeId,
    lastPingAt,
  });
}

export function stopRealtime() {
  if (staleTimer) {
    clearInterval(staleTimer);
    staleTimer = null;
  }

  ioInstance?.close();
  ioInstance = null;
}

export function getIo() {
  return ioInstance;
}

export type { Socket };

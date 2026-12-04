import 'dotenv/config';
import { readFile } from 'node:fs/promises';

import bcrypt from 'bcryptjs';

import { pool } from '../src/db/pool';

const schemaUrl = new URL('../db/schema.sql', import.meta.url);

const ids = {
  admin: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  driver1: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  driver2: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  route1: '11111111-1111-4111-8111-111111111111',
  route2: '22222222-2222-4222-8222-222222222222',
  unit1: '33333333-3333-4333-8333-333333333333',
  unit2: '44444444-4444-4444-8444-444444444444',
} as const;

async function main() {
  const schema = await readFile(schemaUrl, 'utf8');
  await pool.query(schema);

  const adminHash = await bcrypt.hash('admin123', 10);
  const driverHash = await bcrypt.hash('conductor123', 10);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO users (id, username, password_hash, name, role, is_active)
       VALUES ($1, 'admin', $2, 'Administración RutaRikuy', 'ADMIN', true)
       ON CONFLICT (username) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role, is_active = true`,
      [ids.admin, adminHash],
    );

    await client.query(
      `INSERT INTO users (id, username, password_hash, name, role, is_active)
       VALUES
         ($1, 'conductor1', $2, 'Conductor Demo 1', 'DRIVER', true),
         ($3, 'conductor2', $2, 'Conductor Demo 2', 'DRIVER', true)
       ON CONFLICT (username) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role, is_active = true`,
      [ids.driver1, driverHash, ids.driver2],
    );

    await client.query(
      `INSERT INTO routes (id, code, name, color, description, path, is_active)
       VALUES
         ($1, 'DEMO-1', 'Ruta Demo 1 · Centro', '#F58220', 'Recorrido demostrativo por el centro de Huamanga.', $2::jsonb, true),
         ($3, 'DEMO-2', 'Ruta Demo 2 · Mercado', '#102B4E', 'Recorrido demostrativo hacia el mercado.', $4::jsonb, true)
       ON CONFLICT (code) DO UPDATE
       SET name = EXCLUDED.name, color = EXCLUDED.color, description = EXCLUDED.description,
           path = EXCLUDED.path, is_active = true`,
      [
        ids.route1,
        JSON.stringify([
          [-74.2282, -13.1562],
          [-74.226, -13.1572],
          [-74.2239, -13.1588],
          [-74.2218, -13.1605],
          [-74.2196, -13.1624],
        ]),
        ids.route2,
        JSON.stringify([
          [-74.2301, -13.164],
          [-74.227, -13.162],
          [-74.224, -13.1595],
          [-74.2215, -13.157],
          [-74.2185, -13.154],
        ]),
      ],
    );

    const stops = [
      [ids.route1, 'Paradero Demo Plaza', -74.2282, -13.1562, 1],
      [ids.route1, 'Paradero Demo Centro', -74.2239, -13.1588, 2],
      [ids.route1, 'Paradero Demo Hospital', -74.2196, -13.1624, 3],
      [ids.route2, 'Paradero Demo Mercado', -74.2301, -13.164, 1],
      [ids.route2, 'Paradero Demo Avenida', -74.224, -13.1595, 2],
      [ids.route2, 'Paradero Demo Terminal', -74.2185, -13.154, 3],
    ] as const;

    for (const [routeId, name, longitude, latitude, sequence] of stops) {
      await client.query(
        `INSERT INTO stops (route_id, name, latitude, longitude, sequence, is_active)
         VALUES ($1, $2, $3, $4, $5, true)
         ON CONFLICT (route_id, sequence) DO UPDATE
         SET name = EXCLUDED.name, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, is_active = true`,
        [routeId, name, latitude, longitude, sequence],
      );
    }

    await client.query(
      `INSERT INTO units (id, code, plate, route_id, driver_id, is_active)
       VALUES
         ($1, 'A-01', 'DEMO-01', $2, $3, true),
         ($4, 'A-02', 'DEMO-02', $5, $6, true)
       ON CONFLICT (code) DO UPDATE
       SET plate = EXCLUDED.plate, route_id = EXCLUDED.route_id, driver_id = EXCLUDED.driver_id, is_active = true`,
      [ids.unit1, ids.route1, ids.driver1, ids.unit2, ids.route2, ids.driver2],
    );

    await client.query(
      `INSERT INTO feedback (category, message, status)
       SELECT 'SUGERENCIA', 'Opinión de demostración creada por el seed.', 'NEW'
       WHERE NOT EXISTS (SELECT 1 FROM feedback)`,
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  console.log('Base de datos lista.');
  console.log('Administrador: admin / admin123');
  console.log('Conductores: conductor1 / conductor123, conductor2 / conductor123');
  console.log('Datos de rutas y unidades marcados como DEMO.');
}

main()
  .catch((error) => {
    console.error('No se pudo preparar la base de datos:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

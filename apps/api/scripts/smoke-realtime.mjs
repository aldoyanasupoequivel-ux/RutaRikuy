import { io } from 'socket.io-client';

const base = 'http://localhost:3000/api/v1';

async function json(path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(`${response.status} ${JSON.stringify(body)}`);
  }

  return body;
}

const login = await json('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ username: 'conductor1', password: 'conductor123' }),
});

const assignment = await json('/driver/assignment', {
  headers: { Authorization: `Bearer ${login.token}` },
});

const unit = assignment.units[0];

if (!unit) {
  throw new Error('El conductor no tiene unidades asignadas.');
}

const trip = await json('/driver/trips/start', {
  method: 'POST',
  headers: { Authorization: `Bearer ${login.token}` },
  body: JSON.stringify({ unitId: unit.id }),
});

const passenger = io('http://localhost:3000', { transports: ['websocket'] });
const driver = io('http://localhost:3000', {
  transports: ['websocket'],
  auth: { token: login.token },
});

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Sin conexión socket')), 5000);
  passenger.on('connect', () => {
    clearTimeout(timer);
    resolve();
  });
});

const updatePromise = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('No llegó unit:update')), 5000);
  passenger.on('unit:update', (payload) => {
    clearTimeout(timer);
    resolve(payload);
  });
});

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Sin conexión driver socket')), 5000);
  driver.on('connect', () => {
    clearTimeout(timer);
    resolve();
  });
});

const ack = await new Promise((resolve) => {
  driver.emit(
    'driver:location',
    {
      tripId: trip.trip.id,
      latitude: -13.1588,
      longitude: -74.2239,
      accuracy: 8,
      speed: 5,
      heading: 90,
      recordedAt: new Date().toISOString(),
    },
    resolve,
  );
});

const update = await updatePromise;
const active = await json('/units/active');

if (!ack.ok) {
  throw new Error(`Ping rechazado: ${JSON.stringify(ack)}`);
}

if (!active.units.some((item) => item.unitId === unit.id)) {
  throw new Error('La unidad no aparece activa después del ping.');
}

await json(`/driver/trips/${trip.trip.id}/end`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${login.token}` },
  body: JSON.stringify({}),
});

const afterEnd = await json('/units/active');

if (afterEnd.units.some((item) => item.unitId === unit.id)) {
  throw new Error('La unidad sigue activa después de finalizar.');
}

console.log(
  JSON.stringify(
    {
      login: login.user.role,
      unit: unit.code,
      route: unit.route.name,
      tripId: trip.trip.id,
      ack,
      broadcast: update,
      activeBeforeEnd: active.units.length,
      activeAfterEnd: afterEnd.units.length,
    },
    null,
    2,
  ),
);

driver.close();
passenger.close();
process.exit(0);

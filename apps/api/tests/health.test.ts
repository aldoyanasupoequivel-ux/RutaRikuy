import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../src/app';

describe('GET /api/v1/health', () => {
  it('responde con el estado del servicio', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'rutarikuy-api',
    });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('rechaza orígenes CORS no autorizados', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://origen-no-autorizado.example');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CORS_ORIGIN_DENIED');
  });
});

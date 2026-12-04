import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../src/app';

describe('manejo de rutas inexistentes', () => {
  it('responde 404 con un error JSON uniforme', async () => {
    const response = await request(app).get('/api/v1/no-existe');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(response.body.error.requestId).toBeTruthy();
  });
});

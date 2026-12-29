import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Exercise from '../src/models/Exercise';
import Wod from '../src/models/Wod';
import { app } from './app';

const id = new Types.ObjectId().toString();

const send = (method: 'get' | 'post' | 'put' | 'delete', path: string, body?: object) =>
  request(app)[method](path).set('x-user', 'alice').send(body);

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('unexpected errors', () => {
  const fail = () => {
    throw new Error('connect ECONNREFUSED db.internal:27017');
  };
  const entry = { name: 'Back Squat', weight: 80, date: '2026-01-02' };
  const wod = { type: 'forTime', date: '2026-01-02' };

  it.each([
    ['get', '/api/exercises', undefined],
    ['get', '/api/exercises/Back%20Squat', undefined],
    ['get', '/api/exercises/analytics/Back%20Squat', undefined],
    ['post', '/api/exercises', entry],
    ['delete', '/api/exercises/Back%20Squat', undefined],
    ['put', `/api/exercises/Back%20Squat/entries/${id}`, { weight: 80 }],
    ['delete', `/api/exercises/Back%20Squat/entries/${id}`, undefined],
    ['get', '/api/wods', undefined],
    ['post', '/api/wods', wod],
    ['delete', `/api/wods/${id}`, undefined],
    ['post', `/api/wods/${id}/results`, { rxd: true }],
    ['delete', `/api/wods/${id}/results/${id}`, undefined],
  ] as const)('%s %s returns 500 without internal details', async (method, path, body) => {
    for (const model of [Exercise, Wod] as mongoose.Model<any>[]) {
      vi.spyOn(model, 'find').mockImplementation(fail);
      vi.spyOn(model, 'findOne').mockImplementation(fail);
      vi.spyOn(model, 'create').mockImplementation(fail);
      vi.spyOn(model, 'findOneAndUpdate').mockImplementation(fail);
      vi.spyOn(model, 'findByIdAndUpdate').mockImplementation(fail);
      vi.spyOn(model, 'findOneAndDelete').mockImplementation(fail);
    }

    const res = await send(method, path, body).expect(500);

    expect(res.body).toEqual({ error: 'Something went wrong!' });
    expect(console.error).toHaveBeenCalledOnce();
  });
});

describe('bad requests', () => {
  it.each([
    ['delete', '/api/wods/nope', undefined],
    ['post', '/api/wods/nope/results', { rxd: true }],
    ['delete', `/api/wods/nope/results/${id}`, undefined],
    ['delete', `/api/wods/${id}/results/nope`, undefined],
    ['put', '/api/exercises/Back%20Squat/entries/nope', { weight: 80 }],
    ['delete', '/api/exercises/Back%20Squat/entries/nope', undefined],
  ] as const)('%s %s returns 400 for the malformed id', async (method, path, body) => {
    const res = await send(method, path, body).expect(400);

    expect(res.body).toEqual({ error: expect.stringMatching(/^Invalid (id|resultId|entryId)$/) });
  });

  it('requires a signed-in user before checking ids', async () => {
    await request(app).delete('/api/wods/nope').expect(401);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/wods')
      .set({ 'x-user': 'alice', 'content-type': 'application/json' })
      .send('{"type":')
      .expect(400);

    expect(res.body).toEqual({ error: 'Invalid JSON' });
    expect(console.error).not.toHaveBeenCalled();
  });

  it('returns 413 for a too large body', async () => {
    await send('post', '/api/wods', { notes: 'x'.repeat(200_000) }).expect(413);
  });

  it('returns 400 for a malformed URL', async () => {
    await send('get', '/api/exercises/%zz').expect(400);
  });

  it('returns 403 for an unknown origin', async () => {
    const res = await send('get', '/health').set('origin', 'http://evil.test').expect(403);

    expect(res.body).toEqual({ error: 'Not allowed by CORS' });
  });
});

describe('DELETE /api/exercises/:name/entries/:entryId', () => {
  it('deletes the entry, and returns 404 when it does not exist', async () => {
    const { body } = await send('post', '/api/exercises', {
      name: 'Back Squat',
      weight: 80,
      date: '2026-01-02',
    });
    const path = `/api/exercises/Back%20Squat/entries/${body.weightHistory[0]._id}`;

    const res = await send('delete', path).expect(200);
    expect(res.body.weightHistory).toEqual([]);
    await send('delete', path).expect(404);
  });
});

describe('GET /health', () => {
  it('returns 200 while the database is connected', async () => {
    const res = await request(app).get('/health').expect(200);

    expect(res.body).toMatchObject({ status: 'OK', database: 'connected' });
  });

  it('returns 503 while the database is not connected', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(0);

    const res = await request(app).get('/health').expect(503);

    expect(res.body).toMatchObject({ status: 'ERROR', database: 'disconnected' });
  });
});

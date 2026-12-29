import { Types } from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  EXERCISE_DEFINITIONS as FRONTEND_DEFINITIONS,
  EXERCISE_NAMES as FRONTEND_NAMES,
} from '../../frontend/src/types/exercise';
import Exercise, { EXERCISE_NAMES, getExerciseMetric } from '../src/models/Exercise';
import { app } from './app';

const log = (body: object | undefined) =>
  request(app).post('/api/exercises').set('x-user', 'alice').send(body);

const updateEntry = (entryId: string, body: object, name = 'Back Squat') =>
  request(app)
    .put(`/api/exercises/${encodeURIComponent(name)}/entries/${entryId}`)
    .set('x-user', 'alice')
    .send(body);

it('has the same exercises and metrics as the frontend', () => {
  expect(EXERCISE_NAMES).toEqual(FRONTEND_NAMES);
  for (const name of FRONTEND_NAMES) {
    expect([name, getExerciseMetric(name)]).toEqual([name, FRONTEND_DEFINITIONS[name].metric]);
  }
});

describe('POST /api/exercises', () => {
  it('logs entries of one exercise into one document', async () => {
    const entry = { weight: 82.5, reps: 5, sets: 3, notes: 'easy' };

    await log({ name: 'Back Squat', ...entry, date: '2026-01-02' }).expect(201);
    const res = await log({ name: 'Back Squat', weight: 90 }).expect(201);

    expect(await Exercise.countDocuments()).toBe(1);
    expect(res.body).toMatchObject({ userId: 'alice', name: 'Back Squat' });
    expect(res.body.weightHistory[0]).toMatchObject({ ...entry, date: '2026-01-02T00:00:00.000Z' });
    expect(res.body.weightHistory[1].weight).toBe(90);
  });

  it('logs a bodyweight exercise without weight', async () => {
    await log({ name: 'Pull Up', reps: 12 }).expect(201);
  });

  it('uses the current date when the date is empty', async () => {
    const res = await log({ name: 'Pull Up', reps: 12, date: '' }).expect(201);

    const { date } = res.body.weightHistory[0];
    expect(Date.now() - new Date(date).getTime()).toBeLessThan(60_000);
  });

  it.each([
    ['unknown name', { name: 'Nope', weight: 50 }],
    ['missing name', { weight: 50 }],
    ['query operator as a name', { name: { $ne: 'x' }, weight: 50 }],
    ['weight exercise without weight', { name: 'Back Squat', reps: 5 }],
    ['reps exercise without reps', { name: 'Pull Up', weight: 50 }],
    ['too small weight', { name: 'Back Squat', weight: 0 }],
    ['too large weight', { name: 'Back Squat', weight: 301 }],
    ['weight as a string', { name: 'Back Squat', weight: '50' }],
    ['fractional reps', { name: 'Pull Up', reps: 1.5 }],
    ['too many sets', { name: 'Back Squat', weight: 50, sets: 11 }],
    ['too long notes', { name: 'Back Squat', weight: 50, notes: 'x'.repeat(301) }],
    ['invalid date', { name: 'Back Squat', weight: 50, date: '2026-13-45' }],
    ['no body', undefined],
  ])('rejects %s', async (_case, body) => {
    const res = await log(body).expect(400);

    expect(res.body.error).toEqual(expect.any(String));
    expect(await Exercise.countDocuments()).toBe(0);
  });

  it('names the invalid field in the error', async () => {
    const res = await log({ name: 'Back Squat', weight: 999 }).expect(400);

    expect(res.body.error).toMatch(/^weight: .*300/);
  });
});

describe('PUT /api/exercises/:name/entries/:entryId', () => {
  const logEntry = async () => {
    const res = await log({ name: 'Back Squat', weight: 80, reps: 5, notes: 'ok' });
    return res.body.weightHistory[0]._id as string;
  };

  it('changes only the given fields', async () => {
    const res = await updateEntry(await logEntry(), { weight: 85, date: '2026-01-02' }).expect(200);

    expect(res.body.weightHistory[0]).toMatchObject({
      weight: 85,
      reps: 5,
      notes: 'ok',
      date: '2026-01-02T00:00:00.000Z',
    });
  });

  it.each([
    ['negative weight', { weight: -5 }],
    ['too large weight', { weight: 1000 }],
    ['cleared weight', { weight: null }],
    ['too many reps', { reps: 501 }],
    ['zero sets', { sets: 0 }],
    ['too long notes', { notes: 'x'.repeat(301) }],
    ['invalid date', { date: 'nope' }],
  ])('rejects %s', async (_case, body) => {
    const id = await logEntry();

    await updateEntry(id, body).expect(400);
    const [entry] = (await Exercise.findOne().orFail()).weightHistory;
    expect(entry).toMatchObject({ weight: 80, reps: 5, notes: 'ok' });
  });

  it('returns 404 for an unknown entry and 400 for a malformed id', async () => {
    await logEntry();

    await updateEntry(new Types.ObjectId().toString(), { weight: 85 }).expect(404);
    await updateEntry('nope', { weight: 85 }).expect(400);
  });
});

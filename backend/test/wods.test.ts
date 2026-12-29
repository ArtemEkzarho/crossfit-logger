import { Types } from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import Wod from '../src/models/Wod';
import { app } from './app';

const createWod = (user: string, body: object = {}) =>
  request(app)
    .post('/api/wods')
    .set('x-user', user)
    .send({ type: 'forTime', ...body });

const addResult = (user: string, wodId: string, body: object = {}) =>
  request(app)
    .post(`/api/wods/${wodId}/results`)
    .set('x-user', user)
    .send({ timeSeconds: 200, rxd: true, ...body });

const deleteResult = (user: string, wodId: string, resultId: string) =>
  request(app).delete(`/api/wods/${wodId}/results/${resultId}`).set('x-user', user);

it('rejects requests without a signed-in user', async () => {
  await request(app).get('/api/wods').expect(401);
});

describe('POST /api/wods', () => {
  it('saves the fields the client may set', async () => {
    const fields = {
      date: '2026-01-02T00:00:00.000Z',
      type: 'amrap',
      name: 'Cindy',
      movements: [{ name: 'Pull Up', reps: 5 }],
      notes: 'scaled',
    };

    const res = await createWod('alice', fields).expect(201);

    expect(res.body).toMatchObject({ ...fields, createdBy: 'alice', results: [] });
  });

  it('ignores the author, results and id sent by the client', async () => {
    const forgedId = new Types.ObjectId().toString();

    const res = await createWod('alice', {
      _id: forgedId,
      createdBy: 'bob',
      results: [{ userId: 'bob', userName: 'Bob', timeSeconds: 1 }],
    }).expect(201);

    const saved = await Wod.findById(res.body._id).orFail();
    expect(saved.id).not.toBe(forgedId);
    expect(saved.createdBy).toBe('alice');
    expect(saved.results).toHaveLength(0);
  });
});

describe('POST /api/wods validation', () => {
  it.each([
    ['unknown type', { type: 'zzz' }],
    ['missing type', { type: undefined }],
    ['invalid date', { date: 'yesterday' }],
    ['numeric date', { date: 5 }],
    ['name of a wrong type', { name: { a: 1 } }],
    ['too long name', { name: 'x'.repeat(101) }],
    ['too long notes', { notes: 'x'.repeat(1001) }],
    ['movements not an array', { movements: 'Pull Up' }],
    ['movement without a name', { movements: [{ reps: 5 }] }],
    ['movement with a blank name', { movements: [{ name: '  ' }] }],
    ['movement with zero reps', { movements: [{ name: 'Pull Up', reps: 0 }] }],
    ['movement with negative weight', { movements: [{ name: 'Thruster', weight: -1 }] }],
    ['too many movements', { movements: Array(51).fill({ name: 'Pull Up' }) }],
  ])('rejects %s', async (_case, body) => {
    await createWod('alice', body).expect(400);
    expect(await Wod.countDocuments()).toBe(0);
  });

  it('uses the current date when the date is empty', async () => {
    const res = await createWod('alice', { date: '' }).expect(201);

    expect(Date.now() - new Date(res.body.date).getTime()).toBeLessThan(60_000);
  });
});

describe('POST /api/wods/:id/results', () => {
  it('saves the fields the client may set', async () => {
    const wod = await createWod('alice');
    const fields = { timeSeconds: 245, rounds: 3, reps: 7, totalReps: 70, notes: 'ok', rxd: true };

    const res = await addResult('bob', wod.body._id, fields).expect(201);

    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0]).toMatchObject({ ...fields, userId: 'bob', userName: 'name-bob' });
  });

  it('ignores the user, id and log time sent by the client', async () => {
    const wod = await createWod('alice');
    const forgedId = new Types.ObjectId().toString();

    await addResult('alice', wod.body._id, {
      _id: forgedId,
      userId: 'bob',
      userName: 'Bob',
      loggedAt: '2000-01-01',
    }).expect(201);

    const [result] = (await Wod.findById(wod.body._id).orFail()).results;
    expect(result.userId).toBe('alice');
    expect(result.userName).toBe('name-alice');
    expect(result._id.toString()).not.toBe(forgedId);
    expect(result.loggedAt.getFullYear()).not.toBe(2000);
  });
});

describe('POST /api/wods/:id/results validation', () => {
  it.each([
    ['negative time', { timeSeconds: -1 }],
    ['time as a string', { timeSeconds: '200' }],
    ['fractional rounds', { rounds: 1.5 }],
    ['negative reps', { reps: -1 }],
    ['huge total reps', { totalReps: 1_000_000 }],
    ['rxd as a string', { rxd: 'yes' }],
    ['too long notes', { notes: 'x'.repeat(1001) }],
  ])('rejects %s', async (_case, body) => {
    const wod = await createWod('alice');

    await addResult('alice', wod.body._id, body).expect(400);
    expect((await Wod.findById(wod.body._id).orFail()).results).toHaveLength(0);
  });

  it('accepts zero values', async () => {
    const wod = await createWod('alice');

    await addResult('alice', wod.body._id, { timeSeconds: 0, rounds: 0, reps: 0 }).expect(201);
  });
});

describe('DELETE /api/wods/:id/results/:resultId', () => {
  it('deletes only the given result of the current user', async () => {
    const wod = await createWod('alice');
    await addResult('alice', wod.body._id);
    await addResult('alice', wod.body._id);
    const { body } = await addResult('bob', wod.body._id);
    const [first, second, bobs] = body.results;

    const res = await deleteResult('alice', wod.body._id, first._id).expect(200);

    expect(res.body.results.map((r: { _id: string }) => r._id)).toEqual([second._id, bobs._id]);
  });

  it("does not delete another user's result, even with an own result in the WOD", async () => {
    const wod = await createWod('alice');
    await addResult('alice', wod.body._id);
    const { body } = await addResult('bob', wod.body._id);

    await deleteResult('alice', wod.body._id, body.results[1]._id).expect(404);

    expect((await Wod.findById(wod.body._id).orFail()).results).toHaveLength(2);
  });

  it('returns 400 for malformed ids', async () => {
    const id = new Types.ObjectId().toString();

    await deleteResult('alice', 'nope', id).expect(400);
    await deleteResult('alice', id, 'nope').expect(400);
  });
});

describe('DELETE /api/wods/:id', () => {
  it('lets only the author delete a WOD', async () => {
    const wod = await createWod('alice');
    const remove = (user: string) =>
      request(app).delete(`/api/wods/${wod.body._id}`).set('x-user', user);

    await remove('bob').expect(404);
    await remove('alice').expect(200);
    expect(await Wod.countDocuments()).toBe(0);
  });
});

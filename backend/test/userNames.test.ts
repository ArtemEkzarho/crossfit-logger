import { clerkClient } from '@clerk/express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Exercise from '../src/models/Exercise';
import { getUserNames } from '../src/services/userNames';
import { app } from './app';

const getUserList = vi.mocked(clerkClient.users.getUserList);
const ids = (count: number) => Array.from({ length: count }, (_, i) => `user${i}`);

afterEach(() => {
  vi.useRealTimers();
});

describe('getUserNames', () => {
  it('loads all users with one request', async () => {
    const names = await getUserNames(ids(30));

    expect(names.size).toBe(30);
    expect(names.get('user29')).toBe('name-user29');
    expect(getUserList).toHaveBeenCalledTimes(1);
  });

  it('splits more than 100 users, the most Clerk accepts, into batches', async () => {
    expect((await getUserNames(ids(150))).size).toBe(150);

    expect(getUserList.mock.calls.map(([params]) => params?.userId?.length)).toEqual([100, 50]);
  });

  it('requests only users that are not cached', async () => {
    await getUserNames(['alice']);
    await getUserNames(['alice', 'bob', 'bob']);
    await getUserNames(['alice', 'bob']);

    expect(getUserList.mock.calls.map(([params]) => params?.userId)).toEqual([['alice'], ['bob']]);
  });

  it('picks up a changed name after the cache expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await getUserNames(['alice']);
    getUserList.mockResolvedValueOnce({ data: [{ id: 'alice', username: 'renamed' }] } as never);

    vi.advanceTimersByTime(9 * 60_000);
    expect((await getUserNames(['alice'])).get('alice')).toBe('name-alice');
    vi.advanceTimersByTime(2 * 60_000);
    expect((await getUserNames(['alice'])).get('alice')).toBe('renamed');
  });

  it('uses the full name without a username, and Unknown without any name', async () => {
    getUserList.mockResolvedValueOnce({
      data: [
        { id: 'a', username: null, firstName: 'Ann', lastName: 'Lee' },
        { id: 'b', username: null, firstName: null, lastName: null },
      ],
    } as never);

    const names = await getUserNames(['a', 'b', 'deleted']);

    expect([...names]).toEqual([
      ['a', 'Ann Lee'],
      ['b', 'Unknown'],
      ['deleted', 'Unknown'],
    ]);
  });

  it('falls back to Unknown when Clerk fails, and retries next time', async () => {
    getUserList.mockRejectedValueOnce(new Error('rate limit'));

    expect((await getUserNames(['alice'])).get('alice')).toBe('Unknown');
    expect((await getUserNames(['alice'])).get('alice')).toBe('name-alice');
  });
});

describe('GET /api/exercises/analytics/:name', () => {
  const analytics = (name: string) =>
    request(app).get(`/api/exercises/analytics/${name}`).set('x-user', 'user0');

  it('returns every user with a name, using one Clerk request', async () => {
    await Exercise.create(
      ids(12).map((userId) => ({
        userId,
        name: 'Back Squat' as const,
        weightHistory: [{ weight: 80, notes: 'private', date: new Date('2026-01-02') }],
      }))
    );

    const res = await analytics('Back%20Squat').expect(200);

    const names = res.body.map((e: { userName: string }) => e.userName).sort();
    expect(names).toEqual(ids(12).map((id) => `name-${id}`).sort());
    expect(res.body[0].weightHistory[0]).not.toHaveProperty('notes');
    expect(getUserList).toHaveBeenCalledTimes(1);
  });

  it.each(['Nope', '100%25'])('returns 400 for the unknown exercise %s', async (name) => {
    await analytics(name).expect(400);
  });
});

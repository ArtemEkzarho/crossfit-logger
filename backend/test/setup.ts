import type { NextFunction, Request, Response } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';
import { clearUserNameCache } from '../src/services/userNames';

// The signed-in user comes from the x-user header instead of a Clerk session
vi.mock('@clerk/express', () => ({
  clerkMiddleware: () => (_req: Request, _res: Response, next: NextFunction) => next(),
  getAuth: (req: Request) => ({ userId: req.get('x-user') ?? null }),
  clerkClient: {
    users: {
      // Like the real API, returns only 10 users unless a limit is given
      getUserList: vi.fn(async ({ userId, limit = 10 }: { userId: string[]; limit?: number }) => ({
        data: userId.slice(0, limit).map((id) => ({ id, username: `name-${id}` })),
      })),
    },
  },
}));

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  clearUserNameCache();
  vi.clearAllMocks();
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
});

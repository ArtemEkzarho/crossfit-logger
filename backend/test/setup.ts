import type { Request } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';

// The signed-in user comes from the x-user header instead of a Clerk session
vi.mock('@clerk/express', () => ({
  getAuth: (req: Request) => ({ userId: req.get('x-user') ?? null }),
  clerkClient: { users: { getUser: async (id: string) => ({ id, username: `name-${id}` }) } },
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
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
});

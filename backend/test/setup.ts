import type { NextFunction, Request, Response } from 'express'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, inject, vi } from 'vitest'
import { clearUserNameCache } from '../src/services/userNames'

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
}))

beforeAll(async () => {
  // Test files run in parallel, so each one gets its own database
  await mongoose.connect(inject('mongoUri'), { dbName: `test-${randomUUID()}` })
  // Build the indexes here: on a busy machine they would use up the time limit of the first test
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
})

afterAll(async () => {
  await mongoose.disconnect()
})

beforeEach(async () => {
  clearUserNameCache()
  vi.clearAllMocks()
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})))
})

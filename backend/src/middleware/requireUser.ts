import { getAuth } from '@clerk/express'
import { NextFunction, Request, Response } from 'express'
import { HttpError } from './errorHandler'

/** The signed-in user's id; relies on clerkMiddleware() registered in app.ts */
export function getUserId(req: Pick<Request, 'headers'>): string {
  const { userId } = getAuth(req as Request)
  if (!userId) throw new HttpError(401, 'Unauthorized')
  return userId
}

// Replaces Clerk's deprecated requireAuth()
export function requireUser(req: Request, _res: Response, next: NextFunction) {
  getUserId(req)
  next()
}

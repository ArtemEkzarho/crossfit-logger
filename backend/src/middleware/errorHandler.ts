import { Request, Response, NextFunction } from 'express'
import { Error as MongooseError } from 'mongoose'

/** An error whose message is safe to show to the client */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

function toHttpError(err: unknown): HttpError | null {
  if (err instanceof HttpError) return err
  if (err instanceof MongooseError.CastError) return new HttpError(400, `Invalid ${err.path}`)
  if (err instanceof MongooseError.ValidationError) {
    const messages = Object.values(err.errors).map(({ message }) => message)
    return new HttpError(400, messages.join('; '))
  }

  const { type, status, message } = (err ?? {}) as Partial<Error & { type: string; status: number }>
  // Thrown by express.json()
  if (type === 'entity.parse.failed') return new HttpError(400, 'Invalid JSON')
  // Other client errors of Express, such as a too large body or a malformed URL
  if (status && status >= 400 && status < 500)
    return new HttpError(status, message ?? 'Bad request')
  return null
}

// Express 5 passes errors of async handlers here, so handlers need no try/catch
export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err)

  const httpError = toHttpError(err)
  if (httpError) return res.status(httpError.status).json({ error: httpError.message })

  console.error(err)
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? (err as Error)?.message : undefined,
  })
}

import { clerkMiddleware } from '@clerk/express'
import cors from 'cors'
import express, { Request, Response } from 'express'
import mongoose from 'mongoose'
import { errorHandler, HttpError } from './middleware/errorHandler'
import exerciseRoutes from './routes/exercises'
import wodRoutes from './routes/wods'

// A function, because it reads the environment that server.ts loads first
export function createApp() {
  const app = express()

  // Middleware
  const allowedOrigins = ['http://localhost:5173', process.env.FRONTEND_URL].filter(
    Boolean
  ) as string[]

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true)
        } else {
          callback(new HttpError(403, 'Not allowed by CORS'))
        }
      },
      credentials: true,
    })
  )
  app.use(express.json())

  // Clerk middleware - MUST be before routes
  app.use(clerkMiddleware())

  // Health check route
  app.get('/health', (req: Request, res: Response) => {
    const isConnected = mongoose.connection.readyState === mongoose.ConnectionStates.connected
    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? 'OK' : 'ERROR',
      message: 'CrossFit Logger API is running',
      database: isConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    })
  })

  // API Routes
  app.use('/api/exercises', exerciseRoutes)
  app.use('/api/wods', wodRoutes)

  // Must be last
  app.use(errorHandler)

  return app
}

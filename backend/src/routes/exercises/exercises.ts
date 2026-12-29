import { Request, Response } from 'express'
import { getUserId } from '../../middleware/requireUser'
import Exercise, { type ExerciseName } from '../../models/Exercise'

export async function listExercises(req: Request, res: Response) {
  const userId = getUserId(req)
  const exercises = await Exercise.find({ userId }).sort({ updatedAt: -1 })
  res.json(exercises)
}

export async function getExercise(req: Request<{ name: string }>, res: Response) {
  const userId = getUserId(req)
  const name = req.params.name as ExerciseName
  const exercise = await Exercise.findOne({ userId, name })

  if (!exercise) {
    return res.status(404).json({ error: 'Exercise not found' })
  }

  res.json(exercise)
}

export async function logWeight(req: Request, res: Response) {
  const userId = getUserId(req)
  const { name, weight, reps, sets, notes, date } = req.body

  const entry = { weight, reps, sets, notes, date }

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name },
    { $push: { weightHistory: entry } },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )

  res.status(201).json(exercise)
}

export async function deleteExercise(req: Request<{ name: string }>, res: Response) {
  const userId = getUserId(req)
  const name = req.params.name as ExerciseName
  const exercise = await Exercise.findOneAndDelete({ userId, name })

  if (!exercise) {
    return res.status(404).json({ error: 'Exercise not found' })
  }

  res.json({ message: 'Exercise deleted successfully' })
}

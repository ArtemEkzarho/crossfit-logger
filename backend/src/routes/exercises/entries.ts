import { Request, Response } from 'express'
import { Types } from 'mongoose'
import type { z } from 'zod'
import { getUserId } from '../../middleware/requireUser'
import Exercise, {
  type ExerciseName,
  getExerciseMetric,
  isExerciseName,
} from '../../models/Exercise'
import type { logEntriesSchema } from './schemas'

export async function logEntries(req: Request<{ name: string }>, res: Response) {
  const userId = getUserId(req)
  const { name } = req.params
  if (!isExerciseName(name)) return res.status(400).json({ error: 'Unknown exercise' })

  const { entries } = req.body as z.infer<typeof logEntriesSchema>
  const metric = getExerciseMetric(name)
  if (entries.some((entry) => entry[metric] === undefined)) {
    return res.status(400).json({ error: `${metric}: Required for ${name}` })
  }

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name },
    { $push: { weightHistory: { $each: entries } } },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )

  res.status(201).json(exercise)
}

type EntryRequest = Request<{ name: string; entryId: string }>

export async function updateEntry(req: EntryRequest, res: Response) {
  const userId = getUserId(req)
  const name = req.params.name as ExerciseName
  const entryId = new Types.ObjectId(req.params.entryId)

  const metric = getExerciseMetric(name)
  if (req.body[metric] === null) {
    return res.status(400).json({ error: `${metric}: Required for ${name}` })
  }

  const set: Record<string, unknown> = {}
  const unset: Record<string, 1> = {}
  for (const [field, value] of Object.entries(req.body)) {
    if (value === null) unset[`weightHistory.$.${field}`] = 1
    else if (value !== undefined) set[`weightHistory.$.${field}`] = value
  }

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name, 'weightHistory._id': entryId },
    { $set: set, $unset: unset },
    { returnDocument: 'after' }
  )

  if (!exercise) {
    return res.status(404).json({ error: 'Entry not found' })
  }

  res.json(exercise)
}

export async function deleteEntry(req: EntryRequest, res: Response) {
  const userId = getUserId(req)
  const name = req.params.name as ExerciseName
  const entryId = new Types.ObjectId(req.params.entryId)

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name, 'weightHistory._id': entryId },
    { $pull: { weightHistory: { _id: entryId } } },
    { returnDocument: 'after' }
  )

  if (!exercise) {
    return res.status(404).json({ error: 'Entry not found' })
  }

  res.json(exercise)
}

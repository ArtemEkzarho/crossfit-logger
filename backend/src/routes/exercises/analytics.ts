import { Request, Response } from 'express'
import Exercise, { isExerciseName } from '../../models/Exercise'
import { getUserNames } from '../../services/userNames'

// Returns every user's full history for one exercise. The client slices it by period and
// derives the metrics, because all-time PRs need entries from outside the selected period.
export async function getAnalyticsByName(req: Request<{ name: string }>, res: Response) {
  const { name } = req.params
  if (!isExerciseName(name)) {
    return res.status(400).json({ error: 'Unknown exercise' })
  }

  const exercises = await Exercise.find({ name, 'weightHistory.0': { $exists: true } })
    .select('-weightHistory.notes')
    .sort({ updatedAt: -1 })

  const userNames = await getUserNames(exercises.map((e) => e.userId))

  res.json(
    exercises.map((e) => ({
      ...e.toObject(),
      userName: userNames.get(e.userId),
    }))
  )
}

import { Response } from 'express';
import type { ExerciseName } from '../../models/Exercise';
import Exercise from '../../models/Exercise';
import { buildUserNameMap } from './helpers';

// Returns every user's full history for one exercise. The client slices it by period and
// derives the metrics, because all-time PRs need entries from outside the selected period.
export async function getAnalyticsByName(req: any, res: Response) {
  try {
    const name = decodeURIComponent(req.params.name) as ExerciseName;

    const exercises = await Exercise.find({ name, 'weightHistory.0': { $exists: true } })
      .select('-weightHistory.notes')
      .sort({ updatedAt: -1 });

    const userNameMap = await buildUserNameMap([...new Set(exercises.map((e) => e.userId))]);

    res.json(
      exercises.map((e) => ({
        ...e.toObject(),
        userName: userNameMap.get(e.userId) || 'Unknown',
      }))
    );
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

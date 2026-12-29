import { Response } from 'express';
import Exercise, { EXERCISE_NAMES } from '../../models/Exercise';
import { getUserNames } from '../../services/userNames';

// Returns every user's full history for one exercise. The client slices it by period and
// derives the metrics, because all-time PRs need entries from outside the selected period.
export async function getAnalyticsByName(req: any, res: Response) {
  try {
    const { name } = req.params;
    if (!EXERCISE_NAMES.includes(name)) {
      return res.status(400).json({ error: 'Unknown exercise' });
    }

    const exercises = await Exercise.find({ name, 'weightHistory.0': { $exists: true } })
      .select('-weightHistory.notes')
      .sort({ updatedAt: -1 });

    const userNames = await getUserNames(exercises.map((e) => e.userId));

    res.json(
      exercises.map((e) => ({
        ...e.toObject(),
        userName: userNames.get(e.userId),
      }))
    );
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

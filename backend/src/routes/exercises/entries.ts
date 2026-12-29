import { Response } from 'express';
import { Types } from 'mongoose';
import { getAuth } from '@clerk/express';
import Exercise, { getExerciseMetric } from '../../models/Exercise';

export async function updateEntry(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);

    if (!Types.ObjectId.isValid(req.params.entryId)) {
      return res.status(400).json({ error: 'Invalid entry ID' });
    }
    const entryId = new Types.ObjectId(req.params.entryId);

    if (req.body.reps === null && getExerciseMetric(req.params.name) === 'reps') {
      return res.status(400).json({ error: `reps: Required for ${req.params.name}` });
    }

    const set: Record<string, unknown> = {};
    const unset: Record<string, 1> = {};
    for (const [field, value] of Object.entries(req.body)) {
      if (value === null) unset[`weightHistory.$.${field}`] = 1;
      else if (value !== undefined) set[`weightHistory.$.${field}`] = value;
    }

    const exercise = await Exercise.findOneAndUpdate(
      { userId, name: req.params.name, 'weightHistory._id': entryId },
      { $set: set, $unset: unset },
      { returnDocument: 'after' }
    );

    if (!exercise) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json(exercise);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
}

export async function deleteEntry(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);

    if (!Types.ObjectId.isValid(req.params.entryId)) {
      return res.status(400).json({ error: 'Invalid entry ID' });
    }
    const entryId = new Types.ObjectId(req.params.entryId);

    const exercise = await Exercise.findOneAndUpdate(
      { userId, name: req.params.name },
      { $pull: { weightHistory: { _id: entryId } } },
      { returnDocument: 'after' }
    );

    if (!exercise) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    res.json(exercise);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

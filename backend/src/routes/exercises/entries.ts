import { Response } from 'express';
import { Types } from 'mongoose';
import { getAuth } from '@clerk/express';
import Exercise, { getExerciseMetric } from '../../models/Exercise';

export async function updateEntry(req: any, res: Response) {
  const { userId } = getAuth(req);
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
}

export async function deleteEntry(req: any, res: Response) {
  const { userId } = getAuth(req);
  const entryId = new Types.ObjectId(req.params.entryId);

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name: req.params.name, 'weightHistory._id': entryId },
    { $pull: { weightHistory: { _id: entryId } } },
    { returnDocument: 'after' }
  );

  if (!exercise) {
    return res.status(404).json({ error: 'Entry not found' });
  }

  res.json(exercise);
}

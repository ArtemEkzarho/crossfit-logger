import { Response } from 'express';
import { getAuth } from '@clerk/express';
import Exercise from '../../models/Exercise';

export async function listExercises(req: any, res: Response) {
  const { userId } = getAuth(req);
  const exercises = await Exercise.find({ userId }).sort({ updatedAt: -1 });
  res.json(exercises);
}

export async function getExercise(req: any, res: Response) {
  const { userId } = getAuth(req);
  const exercise = await Exercise.findOne({ userId, name: req.params.name });

  if (!exercise) {
    return res.status(404).json({ error: 'Exercise not found' });
  }

  res.json(exercise);
}

export async function logWeight(req: any, res: Response) {
  const { userId } = getAuth(req);
  const { name, weight, reps, sets, notes, date } = req.body;

  const entry = { weight, reps, sets, notes, date };

  const exercise = await Exercise.findOneAndUpdate(
    { userId, name },
    { $push: { weightHistory: entry } },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(201).json(exercise);
}

export async function deleteExercise(req: any, res: Response) {
  const { userId } = getAuth(req);
  const exercise = await Exercise.findOneAndDelete({ userId, name: req.params.name });

  if (!exercise) {
    return res.status(404).json({ error: 'Exercise not found' });
  }

  res.json({ message: 'Exercise deleted successfully' });
}

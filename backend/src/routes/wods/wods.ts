import { Response } from 'express';
import { Types } from 'mongoose';
import { getAuth } from '@clerk/express';
import { clerkClient } from '@clerk/express';
import Wod from '../../models/Wod';

async function resolveUserName(userId: string): Promise<string> {
  try {
    const user = await clerkClient.users.getUser(userId);
    return user.username || [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Unknown';
  } catch {
    return 'Unknown';
  }
}

export async function listWods(_req: unknown, res: Response) {
  try {
    const wods = await Wod.find({}).sort({ date: -1 }).limit(200);
    res.json(wods);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function createWod(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Pick fields explicitly so the client cannot set the author, the results or the id
    const { date, type, name, movements, notes } = req.body;
    const wod = await Wod.create({ createdBy: userId, date, type, name, movements, notes });
    res.status(201).json(wod);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
}

export async function deleteWod(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);
    const wod = await Wod.findOneAndDelete({ _id: req.params.id, createdBy: userId });
    if (!wod) return res.status(404).json({ error: 'WOD not found or not authorized' });
    res.json({ message: 'WOD deleted' });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function addResult(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    const userName = await resolveUserName(userId);

    // Pick fields explicitly so the client cannot log a result as another user
    const { timeSeconds, rounds, reps, totalReps, notes, rxd } = req.body;
    const result = { userId, userName, timeSeconds, rounds, reps, totalReps, notes, rxd };

    const wod = await Wod.findByIdAndUpdate(
      req.params.id,
      { $push: { results: result } },
      { returnDocument: 'after' }
    );

    if (!wod) return res.status(404).json({ error: 'WOD not found' });
    res.status(201).json(wod);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
}

export async function deleteResult(req: any, res: Response) {
  try {
    const { userId } = getAuth(req);
    const { id, resultId } = req.params;

    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(resultId)) {
      return res.status(400).json({ error: 'Invalid WOD or result ID' });
    }

    // $elemMatch: the id and the user must match the same result, not two different ones
    const ownResult = { _id: new Types.ObjectId(resultId), userId };
    const wod = await Wod.findOneAndUpdate(
      { _id: id, results: { $elemMatch: ownResult } },
      { $pull: { results: ownResult } },
      { returnDocument: 'after' }
    );

    if (!wod) return res.status(404).json({ error: 'Result not found or not authorized' });
    res.json(wod);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

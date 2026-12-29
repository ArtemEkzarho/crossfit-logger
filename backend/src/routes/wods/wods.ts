import { Request, Response } from 'express'
import { Types } from 'mongoose'
import { getUserId } from '../../middleware/requireUser'
import Wod from '../../models/Wod'
import { getUserNames } from '../../services/userNames'

export async function listWods(_req: Request, res: Response) {
  const wods = await Wod.find({}).sort({ date: -1 }).limit(200)
  res.json(wods)
}

export async function createWod(req: Request, res: Response) {
  const userId = getUserId(req)

  // Pick fields explicitly so the client cannot set the author, the results or the id
  const { date, type, name, movements, notes } = req.body
  const wod = await Wod.create({ createdBy: userId, date, type, name, movements, notes })
  res.status(201).json(wod)
}

export async function deleteWod(req: Request<{ id: string }>, res: Response) {
  const userId = getUserId(req)
  const wod = await Wod.findOneAndDelete({ _id: req.params.id, createdBy: userId })
  if (!wod) return res.status(404).json({ error: 'WOD not found or not authorized' })
  res.json({ message: 'WOD deleted' })
}

export async function addResult(req: Request<{ id: string }>, res: Response) {
  const userId = getUserId(req)
  const userName = (await getUserNames([userId])).get(userId)

  // Pick fields explicitly so the client cannot log a result as another user
  const { timeSeconds, rounds, reps, totalReps, notes, rxd } = req.body
  const result = { userId, userName, timeSeconds, rounds, reps, totalReps, notes, rxd }

  const wod = await Wod.findByIdAndUpdate(
    req.params.id,
    { $push: { results: result } },
    { returnDocument: 'after' }
  )

  if (!wod) return res.status(404).json({ error: 'WOD not found' })
  res.status(201).json(wod)
}

export async function deleteResult(req: Request<{ id: string; resultId: string }>, res: Response) {
  const userId = getUserId(req)
  const { id, resultId } = req.params

  // $elemMatch: the id and the user must match the same result, not two different ones
  const ownResult = { _id: new Types.ObjectId(resultId), userId }
  const wod = await Wod.findOneAndUpdate(
    { _id: id, results: { $elemMatch: ownResult } },
    { $pull: { results: ownResult } },
    { returnDocument: 'after' }
  )

  if (!wod) return res.status(404).json({ error: 'Result not found or not authorized' })
  res.json(wod)
}

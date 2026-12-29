import type { Exercise, ExerciseName, WeightEntry } from '../../types/exercise'

export const day = (date: string) => Date.parse(date)

/** An entry as the API returns it: the date is UTC midnight */
export const entry = (date: string, fields: Partial<WeightEntry> = {}): WeightEntry => ({
  _id: `${date}-${JSON.stringify(fields)}`,
  date: `${date}T00:00:00.000Z`,
  ...fields,
})

export const exercise = (
  userId: string,
  weightHistory: WeightEntry[],
  name: ExerciseName = 'Back Squat'
): Exercise => ({
  _id: `${userId}-${name}`,
  userId,
  userName: `name-${userId}`,
  name,
  weightHistory,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

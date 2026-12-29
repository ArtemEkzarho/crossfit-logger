import type { Exercise, ExerciseName, WeightEntry } from '../../types/exercise'

/** An entry as the API returns it: the date is UTC midnight */
export const entry = (date: string, fields: Partial<WeightEntry> = {}): WeightEntry => ({
  _id: `${date}-${JSON.stringify(fields)}`,
  date: `${date}T00:00:00.000Z`,
  ...fields,
})

export const exercise = (name: ExerciseName, weightHistory: WeightEntry[] = []): Exercise => ({
  _id: name,
  userId: 'alice',
  name,
  weightHistory,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

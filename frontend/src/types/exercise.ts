// Allowed exercise names - keep in sync with backend
export const EXERCISE_NAMES = [
  // Barbell — weight
  'Deadlift',
  'Power Clean',
  'Squat Clean',
  'Clean and Jerk',
  'Hang Power Clean',
  'Bench Press',
  'Front Squat',
  'Back Squat',
  'Overhead Squat',
  'Push Press',
  'Strict Press',
  'Thruster',
  'Power Snatch',
  'Hang Power Snatch',
  'Snatch',
  'Back Lunges',
  // Bodyweight — reps
  'Push Up',
  'Pull Up',
  'Handstand Push Up',
  'Muscle Up',
  'Ring Dip',
  'Toes to Bar',
  'Sit Up',
  'Air Squat',
  'Burpee',
  'Box Jump',
  'Double Under',
] as const
export type ExerciseName = (typeof EXERCISE_NAMES)[number]

export type ExerciseMetric = 'weight' | 'reps'

export const EXERCISE_DEFINITIONS: Record<ExerciseName, { metric: ExerciseMetric }> = {
  // Barbell — weight
  Deadlift: { metric: 'weight' },
  'Power Clean': { metric: 'weight' },
  'Squat Clean': { metric: 'weight' },
  'Clean and Jerk': { metric: 'weight' },
  'Hang Power Clean': { metric: 'weight' },
  'Bench Press': { metric: 'weight' },
  'Front Squat': { metric: 'weight' },
  'Back Squat': { metric: 'weight' },
  'Overhead Squat': { metric: 'weight' },
  'Push Press': { metric: 'weight' },
  'Strict Press': { metric: 'weight' },
  Thruster: { metric: 'weight' },
  'Power Snatch': { metric: 'weight' },
  'Hang Power Snatch': { metric: 'weight' },
  Snatch: { metric: 'weight' },
  'Back Lunges': { metric: 'weight' },
  // Bodyweight — reps
  'Push Up': { metric: 'reps' },
  'Pull Up': { metric: 'reps' },
  'Handstand Push Up': { metric: 'reps' },
  'Muscle Up': { metric: 'reps' },
  'Ring Dip': { metric: 'reps' },
  'Toes to Bar': { metric: 'reps' },
  'Sit Up': { metric: 'reps' },
  'Air Squat': { metric: 'reps' },
  Burpee: { metric: 'reps' },
  'Box Jump': { metric: 'reps' },
  'Double Under': { metric: 'reps' },
}

export function getExerciseMetric(name: ExerciseName): ExerciseMetric {
  return EXERCISE_DEFINITIONS[name].metric
}

export interface WeightEntry {
  _id: string
  weight?: number
  reps?: number
  sets?: number
  notes?: string
  date: string
}

export interface Exercise {
  _id: string
  userId: string
  userName?: string
  name: ExerciseName
  weightHistory: WeightEntry[]
  createdAt: string
  updatedAt: string
}

type Result = Pick<WeightEntry, 'weight' | 'reps'>

const getMax = (values: (number | undefined)[]): number | undefined => {
  const known = values.filter((value) => value != null)
  return known.length ? Math.max(...known) : undefined
}

/** Reps done with added weight can't be compared with plain ones, so they don't count */
export function getBestValue(results: Result[], metric: ExerciseMetric): number | undefined {
  return metric === 'reps'
    ? getMax(results.filter(({ weight }) => weight == null).map(({ reps }) => reps))
    : getMax(results.map(({ weight }) => weight))
}

/** The personal record */
export function getMaxValue({ name, weightHistory }: Exercise): number | undefined {
  return getBestValue(weightHistory, getExerciseMetric(name))
}

/** The biggest added weight; only for bodyweight exercises */
export function getMaxAddedWeight({ name, weightHistory }: Exercise): number | undefined {
  if (getExerciseMetric(name) === 'weight') return undefined
  return getMax(weightHistory.map(({ weight }) => weight))
}

export interface LogEntryData {
  weight?: number
  reps?: number
  sets?: number
  notes?: string
  date: string
}

/** Null removes the field from the entry */
export interface UpdateWeightEntryData {
  weight?: number | null
  reps?: number | null
  sets?: number | null
  notes?: string | null
  date?: string
}

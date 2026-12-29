import type {
  Exercise,
  ExerciseMetric,
  ExerciseName,
  LogEntryData,
  WeightEntry,
} from '../../types/exercise'
import { EXERCISE_NAMES, getBestValue, getExerciseMetric, getMaxValue } from '../../types/exercise'

export interface Session {
  /** YYYY-MM-DD */
  day: string
  entries: WeightEntry[]
}

/** Training days from the newest; the entries of a day stay in the order they were logged */
export function groupByDay(entries: WeightEntry[]): Session[] {
  const days = new Map<string, WeightEntry[]>()
  for (const entry of entries) {
    const day = entry.date.slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), entry])
  }
  return [...days]
    .map(([day, entries]) => ({ day, entries }))
    .sort((a, b) => (a.day < b.day ? 1 : -1))
}

export function getLastSession(exercise: Exercise | undefined): Session | null {
  return groupByDay(exercise?.weightHistory ?? [])[0] ?? null
}

/** The new record, if the saved entries beat everything before them */
export function getNewRecord(
  before: Exercise | undefined,
  name: ExerciseName,
  saved: Pick<LogEntryData, 'weight' | 'reps'>[]
): { value: number; difference: number } | null {
  const previous = before && getMaxValue(before)
  const value = getBestValue(saved, getExerciseMetric(name))
  if (previous === undefined || value === undefined || value <= previous) return null
  return { value, difference: value - previous }
}

export interface ExerciseOption {
  name: ExerciseName
  group: 'recent' | ExerciseMetric
}

const RECENT_COUNT = 5

/** All exercises to choose from: the last used ones first, the rest by kind */
export function getExerciseOptions(exercises: Exercise[]): ExerciseOption[] {
  const recent = exercises
    .map((exercise) => ({ name: exercise.name, day: getLastSession(exercise)?.day ?? '' }))
    .filter(({ day }) => day !== '')
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, RECENT_COUNT)
    .map(({ name }) => name)
  const rest = EXERCISE_NAMES.filter((name) => !recent.includes(name))
  const ofKind = (group: ExerciseMetric) =>
    rest.filter((name) => getExerciseMetric(name) === group).map((name) => ({ name, group }))

  return [
    ...recent.map((name) => ({ name, group: 'recent' as const })),
    ...ofKind('weight'),
    ...ofKind('reps'),
  ]
}

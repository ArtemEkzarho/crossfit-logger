import type { Exercise, ExerciseName, WeightEntry } from '../../types/exercise'
import { getExerciseMetric } from '../../types/exercise'

export const CHART_METRICS = ['e1rm', 'max', 'volume', 'progress'] as const
export type ChartMetric = (typeof CHART_METRICS)[number]

/** How a single result is scored. Volume and progress are derived from entries and scores. */
export type Score = 'e1rm' | 'weight' | 'reps'

export interface Point {
  value: number
  /** The entry behind the value; absent for weekly volume, which sums several entries */
  entry?: WeightEntry
  /** Estimated 1RM from a set too long for the formula to be accurate */
  isRough?: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_RELIABLE_REPS = 10

export function getAvailableMetrics(exercise: ExerciseName): readonly ChartMetric[] {
  return getExerciseMetric(exercise) === 'weight'
    ? CHART_METRICS
    : CHART_METRICS.filter((metric) => metric !== 'e1rm')
}

export function resolveMetric(metric: ChartMetric, exercise: ExerciseName): ChartMetric {
  return getAvailableMetrics(exercise).includes(metric) ? metric : 'max'
}

export function getScore(metric: ChartMetric, exercise: ExerciseName): Score {
  if (getExerciseMetric(exercise) === 'reps') return 'reps'
  return metric === 'max' ? 'weight' : 'e1rm'
}

export function scoreEntry(entry: WeightEntry, score: Score): Point | null {
  if (score === 'reps') {
    // Reps done with added weight can't be compared with plain ones
    return entry.reps == null || entry.weight != null ? null : { value: entry.reps, entry }
  }
  if (entry.weight == null) return null
  if (score === 'weight') return { value: entry.weight, entry }

  // Epley formula. A single is the 1RM itself; without reps the weight is a safe lower bound.
  const reps = entry.reps ?? 1
  if (reps <= 1) return { value: entry.weight, entry }
  return {
    value: entry.weight * (1 + reps / 30),
    entry,
    isRough: reps > MAX_RELIABLE_REPS,
  }
}

/** Null when the entry lacks the data needed to calculate volume */
export function getEntryVolume(entry: WeightEntry, exercise: ExerciseName): number | null {
  if (entry.reps == null) return null
  const reps = entry.reps * (entry.sets ?? 1)
  if (getExerciseMetric(exercise) === 'reps') return reps
  return entry.weight == null ? null : entry.weight * reps
}

/** Volume of each week with training, by its Monday */
export function getWeeklyVolume({ name, weightHistory }: Exercise): Map<number, number> {
  const weeks = new Map<number, number>()
  for (const entry of weightHistory) {
    const volume = getEntryVolume(entry, name)
    if (volume == null) continue
    const week = weekStartOf(dayOf(entry))
    weeks.set(week, (weeks.get(week) ?? 0) + volume)
  }
  return weeks
}

// Entry dates are calendar days stored as UTC midnight, so all date maths is done in UTC

export function dayOf(entry: WeightEntry): number {
  return Math.floor(new Date(entry.date).getTime() / DAY_MS) * DAY_MS
}

/** The user's current calendar day, in the same form as dayOf */
export function getToday(): number {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

export function addDays(day: number, count: number): number {
  return day + count * DAY_MS
}

export function daysBetween(from: number, to: number): number {
  return Math.round((to - from) / DAY_MS)
}

/** Monday of the week containing the day */
export function weekStartOf(day: number): number {
  return addDays(day, -((new Date(day).getUTCDay() + 6) % 7))
}

/** First day of a period of the given length that ends today */
export function getPeriodStart(today: number, period: number): number {
  return addDays(today, 1 - period)
}

/** Best result of each training day, in chronological order */
export function getDailyBest(entries: WeightEntry[], score: Score): [day: number, point: Point][] {
  const best = new Map<number, Point>()
  for (const entry of entries) {
    const point = scoreEntry(entry, score)
    if (!point) continue
    const day = dayOf(entry)
    const current = best.get(day)
    if (!current || point.value > current.value) best.set(day, point)
  }
  return [...best].sort(([a], [b]) => a - b)
}

/** All-time best; on a tie, the day it was first achieved */
export function getRecord(
  dailyBest: [day: number, point: Point][]
): { day: number; point: Point } | null {
  let record: { day: number; point: Point } | null = null
  for (const [day, point] of dailyBest) {
    if (!record || point.value > record.point.value) record = { day, point }
  }
  return record
}

/**
 * Best result of the first and of the last third of the given training days, so that one easy day
 * at either end doesn't decide the outcome. Null without days; a single day is both.
 */
export function getFirstAndLastBest(dailyBest: [day: number, point: Point][]) {
  const third = Math.max(1, Math.round(dailyBest.length / 3))
  const first = getRecord(dailyBest.slice(0, third))
  const last = getRecord(dailyBest.slice(-third))
  return first && last && { first, last }
}

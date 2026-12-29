import type { Exercise, ExerciseName, WeightEntry } from '../../types/exercise'
import { getExerciseMetric } from '../../types/exercise'
import { dayOf, getPeriodStart, scoreEntry } from '../Dashboard/metrics'
import { roundToPlates } from './entryForm'
import { PERCENTAGES } from './percentages'

type Result = Pick<WeightEntry, 'weight' | 'reps'>

const REP_TARGETS = [1, 3, 5, 10] as const
const RECENT_DAYS = 90
const MAX_EXPECTED_REPS = 10

// The Epley formula, the same as in the analytics
const REPS_FACTOR = 30

export interface OneRepMax {
  value: number
  /** From the last 90 days; otherwise from all time, because there is nothing recent */
  isRecent: boolean
  /** Only sets too long for the formula to be accurate were available */
  isRough: boolean
}

function getBestEstimate(entries: WeightEntry[]): Omit<OneRepMax, 'isRecent'> | null {
  const points = entries.map((entry) => scoreEntry(entry, 'e1rm')).filter((point) => point !== null)
  if (points.length === 0) return null

  const reliable = points.filter(({ isRough }) => !isRough)
  if (reliable.length === 0) {
    return { value: Math.max(...points.map(({ value }) => value)), isRough: true }
  }
  return {
    // A long set still proves that its weight can be lifted once
    value: Math.max(
      ...reliable.map(({ value }) => value),
      ...entries.map(({ weight }) => weight ?? 0)
    ),
    isRough: false,
  }
}

/** Estimated one-rep max to plan the training from; only for barbell exercises */
export function getOneRepMax(exercise: Exercise, today: number): OneRepMax | null {
  if (getExerciseMetric(exercise.name) === 'reps') return null

  const start = getPeriodStart(today, RECENT_DAYS)
  const recent = getBestEstimate(exercise.weightHistory.filter((entry) => dayOf(entry) >= start))
  if (recent) return { ...recent, isRecent: true }

  const allTime = getBestEstimate(exercise.weightHistory)
  return allTime && { ...allTime, isRecent: false }
}

/** Who lifted a weight 5 times has lifted it 3 times too. No reps means at least one. */
function getBestFor<T extends Result>(results: T[], reps: number): T | null {
  let best: T | null = null
  for (const result of results) {
    if (result.weight == null || (result.reps ?? 1) < reps) continue
    if (!best || result.weight > best.weight!) best = result
  }
  return best
}

export interface RepRecord {
  reps: number
  /** Null when it is neither lifted nor can be estimated */
  weight: number | null
  /** The entry with the record; null when the weight is estimated */
  entry: WeightEntry | null
}

/** Biggest weights for 1, 3, 5 and 10 reps; of a bodyweight exercise, added weights */
export function getRepRecords(exercise: Exercise, today: number): RepRecord[] | null {
  // On a tie the record belongs to the first day
  const entries = [...exercise.weightHistory].sort((a, b) => dayOf(a) - dayOf(b))
  if (!getBestFor(entries, 1)) return null

  const oneRepMax = getOneRepMax(exercise, today)
  return REP_TARGETS.map((reps) => {
    const entry = getBestFor(entries, reps)
    if (entry) return { reps, weight: entry.weight!, entry }
    const estimate = oneRepMax && roundToPlates(oneRepMax.value / (1 + reps / REPS_FACTOR))
    return { reps, weight: estimate, entry: null }
  })
}

export interface WorkingWeight {
  percent: number
  weight: number
  /** How many reps to expect with this weight; null for more than 10 */
  reps: number | null
}

export function getWorkingWeights({ value }: OneRepMax): WorkingWeight[] {
  return PERCENTAGES.map((percent) => {
    const weight = roundToPlates((value * percent) / 100)
    // The small addition is for results like 9.999999
    const reps = Math.max(1, Math.floor(REPS_FACTOR * (value / weight - 1) + 1e-6))
    return { percent, weight, reps: reps > MAX_EXPECTED_REPS ? null : reps }
  })
}

/** The improved record for the lowest number of reps, if any */
export function getNewRepRecord(
  before: Exercise | undefined,
  name: ExerciseName,
  saved: Result[]
): { reps: number; value: number; difference: number } | null {
  if (!before || before.name !== name) return null
  for (const reps of REP_TARGETS) {
    const previous = getBestFor<Result>(before.weightHistory, reps)?.weight
    const value = getBestFor(saved, reps)?.weight
    if (previous != null && value != null && value > previous) {
      return { reps, value, difference: value - previous }
    }
  }
  return null
}

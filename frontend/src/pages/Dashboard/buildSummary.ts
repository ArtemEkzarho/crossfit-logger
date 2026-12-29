import type { Exercise } from '../../types/exercise'
import type { Point, Score } from './metrics'
import {
  addDays,
  dayOf,
  daysBetween,
  getDailyBest,
  getFirstAndLastBest,
  getPeriodStart,
  getRecord,
  getWeeklyVolume,
  weekStartOf,
} from './metrics'

export interface Summary {
  record: { day: number; point: Point }
  daysSinceRecord: number
  /** Best of the last third of training days vs the first third; null with fewer than two days */
  change: { from: number; to: number; value: number; percent: number } | null
  trainingDays: number
}

export interface VolumeSummary {
  /** The current week, not finished yet */
  thisWeek: number
  /** Over the finished weeks of the period, weeks without training included; null without any */
  average: number | null
  /** All-time, the current week included */
  biggest: { week: number; value: number } | null
  trainingDays: number
}

function countTrainingDays({ weightHistory }: Exercise, start: number): number {
  return new Set(weightHistory.map(dayOf).filter((day) => day >= start)).size
}

export function buildSummary(
  exercise: Exercise,
  score: Score,
  period: number,
  today: number
): Summary | null {
  const dailyBest = getDailyBest(exercise.weightHistory, score)
  const record = getRecord(dailyBest)
  if (!record) return null

  const start = getPeriodStart(today, period)
  const inPeriod = dailyBest.filter(([day]) => day >= start)

  const ends = inPeriod.length >= 2 ? getFirstAndLastBest(inPeriod) : null
  let change: Summary['change'] = null
  if (ends) {
    const { first, last } = ends
    const value = last.point.value - first.point.value
    change = { from: first.day, to: last.day, value, percent: (value / first.point.value) * 100 }
  }

  return {
    record,
    daysSinceRecord: Math.max(0, daysBetween(record.day, today)),
    change,
    trainingDays: countTrainingDays(exercise, start),
  }
}

export function buildVolumeSummary(
  exercise: Exercise,
  period: number,
  today: number
): VolumeSummary | null {
  if (exercise.weightHistory.length === 0) return null

  const volumes = getWeeklyVolume(exercise)
  const currentWeek = weekStartOf(today)
  const periodStart = getPeriodStart(today, period)

  let biggest: VolumeSummary['biggest'] = null
  for (const [week, value] of [...volumes].sort(([a], [b]) => a - b)) {
    if (!biggest || value > biggest.value) biggest = { week, value }
  }

  // Weeks before the very first entry are not a break in training
  const firstWeek = weekStartOf(Math.min(...exercise.weightHistory.map(dayOf)))
  const from = Math.max(firstWeek, weekStartOf(periodStart))
  let total = 0
  let count = 0
  for (let week = from; week < currentWeek; week = addDays(week, 7)) {
    total += volumes.get(week) ?? 0
    count++
  }

  return {
    thisWeek: volumes.get(currentWeek) ?? 0,
    average: biggest && count > 0 ? total / count : null,
    biggest,
    trainingDays: countTrainingDays(exercise, periodStart),
  }
}

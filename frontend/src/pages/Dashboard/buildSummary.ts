import type { Exercise } from '../../types/exercise'
import type { Point, Score } from './metrics'
import { dayOf, daysBetween, getDailyBest, getPeriodStart, getRecord } from './metrics'

export interface Summary {
  record: { day: number; point: Point }
  daysSinceRecord: number
  /** Last training day vs the first one in the period; null with fewer than two days */
  change: { from: number; to: number; value: number; percent: number } | null
  trainingDays: number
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

  let change: Summary['change'] = null
  if (inPeriod.length >= 2) {
    const [from, first] = inPeriod[0]
    const [to, last] = inPeriod[inPeriod.length - 1]
    const value = last.value - first.value
    change = { from, to, value, percent: (value / first.value) * 100 }
  }

  return {
    record,
    daysSinceRecord: Math.max(0, daysBetween(record.day, today)),
    change,
    trainingDays: new Set(exercise.weightHistory.map(dayOf).filter((day) => day >= start)).size,
  }
}

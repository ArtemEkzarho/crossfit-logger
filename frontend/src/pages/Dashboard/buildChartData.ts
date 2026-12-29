import type { Exercise } from '../../types/exercise'
import type { ChartMetric, Point } from './metrics'
import {
  addDays,
  dayOf,
  daysBetween,
  getDailyBest,
  getEntryVolume,
  getPeriodStart,
  getRecord,
  getScore,
  weekStartOf,
} from './metrics'
import { USER_COLORS } from './userColors'

export interface ChartSeries {
  userId: string
  name: string
  color: string
}

export interface ChartRow {
  day: number
  points: Record<string, Point | undefined>
}

export interface ChartRecord extends ChartSeries {
  day: number
  point: Point
}

export interface ChartData {
  rows: ChartRow[]
  series: ChartSeries[]
  /** All-time PRs of users who have no results in the period */
  records: ChartRecord[]
  domain: [number, number]
  ticks: number[]
}

const TICK_COUNT = 6

function buildTicks([start, end]: [number, number]): number[] {
  const step = Math.max(1, Math.ceil(daysBetween(start, end) / TICK_COUNT))
  const ticks: number[] = []
  for (let day = end; day >= start; day = addDays(day, -step)) ticks.unshift(day)
  return ticks
}

/**
 * Colors by user id, in the order users started the exercise. The server sorts by the last update,
 * so using its order would change everyone's color with each new entry.
 */
function assignColors(exercises: Exercise[]): Map<string, string> {
  const sorted = [...exercises].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || (a.userId < b.userId ? -1 : 1)
  )
  return new Map(sorted.map(({ userId }, i) => [userId, USER_COLORS[i % USER_COLORS.length]]))
}

export function buildChartData(
  exercises: Exercise[],
  metric: ChartMetric,
  period: number,
  today: number
): ChartData {
  const isVolume = metric === 'volume'
  const periodStart = getPeriodStart(today, period)
  // Volume is compared week to week, so the first week is always shown in full
  const start = isVolume ? weekStartOf(periodStart) : periodStart

  const rows = new Map<number, ChartRow>()
  const series: ChartSeries[] = []
  const records: ChartRecord[] = []

  const addPoint = (day: number, userId: string, point: Point) => {
    const row = rows.get(day) ?? { day, points: {} }
    row.points[userId] = point
    rows.set(day, row)
  }

  const colors = assignColors(exercises)

  exercises.forEach((exercise) => {
    const { userId } = exercise
    const user: ChartSeries = {
      userId,
      name: exercise.userName || 'Unknown',
      color: colors.get(userId)!,
    }

    if (isVolume) {
      const weeks = new Map<number, number>()
      for (const entry of exercise.weightHistory) {
        const day = dayOf(entry)
        const volume = getEntryVolume(entry, exercise.name)
        if (day < start || volume == null) continue
        const week = weekStartOf(day)
        weeks.set(week, (weeks.get(week) ?? 0) + volume)
      }
      if (weeks.size === 0) return
      weeks.forEach((value, week) => addPoint(week, userId, { value }))
      series.push(user)
      return
    }

    const dailyBest = getDailyBest(exercise.weightHistory, getScore(metric, exercise.name))
    const inPeriod = dailyBest.filter(([day]) => day >= start)

    if (inPeriod.length === 0) {
      const record = getRecord(dailyBest)
      if (record && metric !== 'progress') records.push({ ...user, ...record })
      return
    }

    const base = inPeriod[0][1].value
    inPeriod.forEach(([day, point]) =>
      addPoint(
        day,
        userId,
        metric === 'progress' ? { ...point, value: (point.value / base - 1) * 100 } : point
      )
    )
    series.push(user)
  })

  // Weeks without training stay on the axis as gaps
  if (isVolume && series.length > 0) {
    for (let week = start; week <= today; week = addDays(week, 7)) {
      if (!rows.has(week)) rows.set(week, { day: week, points: {} })
    }
  }

  const sortedRows = [...rows.values()].sort((a, b) => a.day - b.day)
  const lastDay = sortedRows.length > 0 ? sortedRows[sortedRows.length - 1].day : today
  const domain: [number, number] = [start, Math.max(today, lastDay)]

  // Recharts draws neither the axis nor reference lines without data
  if (sortedRows.length === 0) sortedRows.push(...domain.map((day) => ({ day, points: {} })))

  return { rows: sortedRows, series, records, domain, ticks: buildTicks(domain) }
}

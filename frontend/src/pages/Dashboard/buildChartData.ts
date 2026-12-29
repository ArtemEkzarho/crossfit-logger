import type { Exercise } from '../../types/exercise'
import type { ChartMetric, Point } from './metrics'
import {
  addDays,
  daysBetween,
  getDailyBest,
  getFirstAndLastBest,
  getPeriodStart,
  getRecord,
  getScore,
  getWeeklyVolume,
  weekStartOf,
} from './metrics'
import { OWN_COLOR, getUserLook, type Marker } from './userColors'

export interface ChartUser {
  userId: string
  name: string
  color: string
  marker: Marker
}

export interface ChartSeries extends ChartUser {
  /** Normal when there is no one to emphasise; otherwise everyone else is muted */
  emphasis: 'own' | 'highlighted' | 'normal' | 'muted'
}

export interface ChartRow {
  day: number
  points: Record<string, Point | undefined>
}

export interface ChartRecord extends ChartUser {
  day: number
  point: Point
}

export interface ChartData {
  rows: ChartRow[]
  /** The viewer first */
  series: ChartSeries[]
  /** The viewer's all-time PR, for metrics where it is on the chart's scale */
  ownRecord: ChartRecord | null
  /** All-time PRs of other users who have no results in the period */
  records: ChartRecord[]
  domain: [number, number]
  ticks: number[]
}

/** Who is looking at the chart, and whom they chose to compare with */
export interface Viewer {
  ownUserId?: string | null
  highlighted?: readonly string[]
}

const TICK_COUNT = 6

function buildTicks([start, end]: [number, number]): number[] {
  const step = Math.max(1, Math.ceil(daysBetween(start, end) / TICK_COUNT))
  const ticks: number[] = []
  for (let day = end; day >= start; day = addDays(day, -step)) ticks.unshift(day)
  return ticks
}

/**
 * Looks by user id. Other users get theirs in the order they started the exercise. The server sorts
 * by the last update, so using its order would change everyone's color with each new entry.
 */
function assignLooks(exercises: Exercise[], ownUserId: Viewer['ownUserId']) {
  const others = exercises
    .filter(({ userId }) => userId !== ownUserId)
    .sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || (a.userId < b.userId ? -1 : 1)
    )
  return new Map(others.map(({ userId }, i) => [userId, getUserLook(i)]))
}

function emphasise(users: ChartUser[], { ownUserId, highlighted = [] }: Viewer): ChartSeries[] {
  const isOwn = ({ userId }: ChartUser) => userId === ownUserId
  const isHighlighted = ({ userId }: ChartUser) => highlighted.includes(userId)
  const rest = users.some((user) => isOwn(user) || isHighlighted(user)) ? 'muted' : 'normal'

  return [...users.filter(isOwn), ...users.filter((user) => !isOwn(user))].map((user) => ({
    ...user,
    emphasis: isOwn(user) ? 'own' : isHighlighted(user) ? 'highlighted' : rest,
  }))
}

export function buildChartData(
  exercises: Exercise[],
  metric: ChartMetric,
  period: number,
  today: number,
  { ownUserId, highlighted = [] }: Viewer = {}
): ChartData {
  const isVolume = metric === 'volume'
  const periodStart = getPeriodStart(today, period)
  // Volume is compared week to week, so the first week is always shown in full
  const start = isVolume ? weekStartOf(periodStart) : periodStart

  const rows = new Map<number, ChartRow>()
  const users: ChartUser[] = []
  const records: ChartRecord[] = []
  let ownRecord: ChartRecord | null = null

  const addPoint = (day: number, userId: string, point: Point) => {
    const row = rows.get(day) ?? { day, points: {} }
    row.points[userId] = point
    rows.set(day, row)
  }

  const looks = assignLooks(exercises, ownUserId)

  for (const exercise of exercises) {
    const { userId } = exercise
    const user: ChartUser = {
      userId,
      name: exercise.userName || 'Unknown',
      ...(looks.get(userId) ?? { color: OWN_COLOR, marker: 'circle' }),
    }

    if (isVolume) {
      const weeks = [...getWeeklyVolume(exercise)].filter(([week]) => week >= start)
      if (weeks.length === 0) continue
      weeks.forEach(([week, value]) => addPoint(week, userId, { value }))
      users.push(user)
      continue
    }

    const dailyBest = getDailyBest(exercise.weightHistory, getScore(metric, exercise.name))
    const inPeriod = dailyBest.filter(([day]) => day >= start)

    const isOwn = userId === ownUserId
    const record = metric === 'progress' ? null : getRecord(dailyBest)
    if (record && isOwn) ownRecord = { ...user, ...record }

    if (inPeriod.length === 0) {
      if (record && !isOwn) records.push({ ...user, ...record })
      continue
    }

    const base = getFirstAndLastBest(inPeriod)!.first.point.value
    inPeriod.forEach(([day, point]) =>
      addPoint(
        day,
        userId,
        metric === 'progress' ? { ...point, value: (point.value / base - 1) * 100 } : point
      )
    )
    users.push(user)
  }

  // Weeks without training stay on the axis as gaps
  if (isVolume && users.length > 0) {
    for (let week = start; week <= today; week = addDays(week, 7)) {
      if (!rows.has(week)) rows.set(week, { day: week, points: {} })
    }
  }

  const sortedRows = [...rows.values()].sort((a, b) => a.day - b.day)
  const lastDay = sortedRows.length > 0 ? sortedRows[sortedRows.length - 1].day : today
  const domain: [number, number] = [start, Math.max(today, lastDay)]

  // Recharts draws neither the axis nor reference lines without data
  if (sortedRows.length === 0) sortedRows.push(...domain.map((day) => ({ day, points: {} })))

  return {
    rows: sortedRows,
    series: emphasise(users, { ownUserId, highlighted }),
    ownRecord,
    records,
    domain,
    ticks: buildTicks(domain),
  }
}

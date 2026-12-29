import { describe, expect, it } from 'vitest'
import type { Exercise } from '../../types/exercise'
import { type ChartData, buildChartData } from './buildChartData'
import { buildSummary } from './buildSummary'
import type { ChartMetric } from './metrics'
import { day, entry, exercise } from './testData'

// A Friday
const TODAY = day('2026-01-30')

const build = (
  exercises: Exercise[],
  metric: ChartMetric,
  { period = 30, ...viewer }: { period?: number; ownUserId?: string; highlighted?: string[] } = {}
) => buildChartData(exercises, metric, period, TODAY, viewer)

/** Rows as [date, { user: value }] */
const values = ({ rows }: ChartData) =>
  rows.map((row) => [
    new Date(row.day).toISOString().slice(0, 10),
    Object.fromEntries(Object.entries(row.points).map(([user, point]) => [user, point?.value])),
  ])

describe('results', () => {
  it('shows the daily best of each user, one row per day', () => {
    const data = build(
      [
        exercise('alice', [
          entry('2026-01-20', { weight: 90 }),
          entry('2026-01-10', { weight: 80 }),
          entry('2026-01-10', { weight: 85 }),
        ]),
        exercise('bob', [entry('2026-01-10', { weight: 100 })]),
      ],
      'max'
    )

    expect(values(data)).toEqual([
      ['2026-01-10', { alice: 85, bob: 100 }],
      ['2026-01-20', { alice: 90 }],
    ])
    expect(data.series.map(({ userId, name }) => [userId, name])).toEqual([
      ['alice', 'name-alice'],
      ['bob', 'name-bob'],
    ])
    expect(data.series[0].color).not.toBe(data.series[1].color)
    expect(data.records).toEqual([])
  })

  it('includes the first day of the period but not the day before', () => {
    const data = build(
      [
        exercise('alice', [
          entry('2025-12-31', { weight: 80 }),
          entry('2026-01-01', { weight: 90 }),
        ]),
      ],
      'max'
    )

    expect(values(data)).toEqual([['2026-01-01', { alice: 90 }]])
    expect(data.domain).toEqual([day('2026-01-01'), TODAY])
  })

  it('shows estimated 1RM', () => {
    const data = build([exercise('alice', [entry('2026-01-10', { weight: 90, reps: 5 })])], 'e1rm')

    expect(data.rows[0].points.alice?.value).toBeCloseTo(105)
  })

  it('shows reps for a bodyweight exercise', () => {
    const data = build([exercise('alice', [entry('2026-01-10', { reps: 12 })], 'Pull Up')], 'max')

    expect(values(data)).toEqual([['2026-01-10', { alice: 12 }]])
  })

  it('extends the axis to an entry dated in the future', () => {
    const data = build([exercise('alice', [entry('2026-02-02', { weight: 90 })])], 'max')

    expect(data.domain[1]).toBe(day('2026-02-02'))
  })
})

describe('colors', () => {
  const users = [
    { ...exercise('zoe', [entry('2026-01-10', { weight: 80 })]), createdAt: '2025-01-01' },
    { ...exercise('bob', [entry('2025-05-01', { weight: 90 })]), createdAt: '2025-02-01' },
    { ...exercise('alice', [entry('2026-01-10', { weight: 70 })]), createdAt: '2025-03-01' },
  ]
  const colors = (exercises: Exercise[]) => {
    const { series, records } = build(exercises, 'max')
    return Object.fromEntries([...series, ...records].map((user) => [user.userId, user.color]))
  }

  it('are different and do not depend on the order from the server', () => {
    const expected = colors(users)

    expect(new Set(Object.values(expected)).size).toBe(3)
    expect(colors([users[2], users[0], users[1]])).toEqual(expected)
    expect(colors([...users].reverse())).toEqual(expected)
  })

  it('stay the same when a new user joins', () => {
    const newcomer = {
      ...exercise('adam', [entry('2026-01-10', { weight: 60 })]),
      createdAt: '2026-01-10',
    }

    expect(colors([newcomer, ...users])).toMatchObject(colors(users))
  })
})

describe('own color', () => {
  const users = Array.from({ length: 20 }, (_, i) => ({
    ...exercise(`user-${i}`, [entry('2026-01-10', { weight: 80 })]),
    createdAt: new Date(day('2025-01-01') + i * 86_400_000).toISOString(),
  }))
  const looks = (ownUserId: string) =>
    build(users, 'max', { ownUserId }).series.map(({ color, marker }) => ({ color, marker }))

  it('is the same whoever started the exercise first, and nobody else gets it', () => {
    const [own, ...others] = looks('user-0')

    expect(looks('user-15')[0]).toEqual(own)
    expect(others.map(({ color }) => color)).not.toContain(own.color)
  })

  it('leaves 20 users distinguishable by color and marker', () => {
    expect(new Set(looks('user-0').map((look) => JSON.stringify(look))).size).toBe(20)
  })
})

describe('users without results in the period', () => {
  const inactive = exercise('bob', [
    entry('2025-05-01', { weight: 120 }),
    entry('2025-06-01', { weight: 100 }),
  ])

  it('appear as an all-time record instead of a line', () => {
    const data = build([exercise('alice', [entry('2026-01-10', { weight: 80 })]), inactive], 'max')

    expect(data.series.map((s) => s.userId)).toEqual(['alice'])
    expect(data.records).toMatchObject([
      { userId: 'bob', day: day('2025-05-01'), point: { value: 120 } },
    ])
  })

  it.each(['progress', 'volume'] as const)('are left out of %s', (metric) => {
    const data = build([inactive], metric)

    expect(data.series).toEqual([])
    expect(data.records).toEqual([])
  })
})

describe('emphasis', () => {
  const users = ['alice', 'bob', 'carol'].map((user) =>
    exercise(user, [entry('2026-01-10', { weight: 80, reps: 5 })])
  )
  const emphasis = (viewer: { ownUserId?: string; highlighted?: string[] }, metric = 'max') =>
    build(users, metric as ChartMetric, viewer).series.map((s) => [s.userId, s.emphasis])

  it.each(['max', 'volume'])('puts the viewer first and mutes the others for %s', (metric) => {
    expect(emphasis({ ownUserId: 'bob' }, metric)).toEqual([
      ['bob', 'own'],
      ['alice', 'muted'],
      ['carol', 'muted'],
    ])
  })

  it('shows a highlighted user along with the viewer', () => {
    expect(emphasis({ ownUserId: 'bob', highlighted: ['carol'] })).toEqual([
      ['bob', 'own'],
      ['alice', 'muted'],
      ['carol', 'highlighted'],
    ])
  })

  it('mutes nobody while there is no one to emphasise', () => {
    const normal = users.map(({ userId }) => [userId, 'normal'])

    expect(emphasis({ ownUserId: 'dave' })).toEqual(normal)
    // Highlighted earlier, for another exercise
    expect(emphasis({ ownUserId: 'dave', highlighted: ['erin'] })).toEqual(normal)
  })
})

describe('own record', () => {
  const own = exercise('alice', [
    entry('2025-05-01', { weight: 120 }),
    entry('2026-01-10', { weight: 80 }),
  ])
  const bob = exercise('bob', [entry('2025-05-01', { weight: 200 })])

  it.each(['max', 'e1rm'] as const)('is always given for %s', (metric) => {
    const data = build([own, bob], metric, { ownUserId: 'alice' })

    expect(data.ownRecord).toMatchObject({ day: day('2025-05-01'), point: { value: 120 } })
  })

  it('is given without results in the period and is not listed with inactive users', () => {
    const data = build([own, bob], 'max', { ownUserId: 'bob' })

    expect(data.ownRecord?.point.value).toBe(200)
    expect(data.records).toEqual([])
  })

  it.each(['progress', 'volume'] as const)('is not given for %s', (metric) => {
    expect(build([own], metric, { ownUserId: 'alice' }).ownRecord).toBeNull()
  })

  it('is not given to someone who has never done the exercise', () => {
    expect(build([own], 'max', { ownUserId: 'carol' }).ownRecord).toBeNull()
  })
})

describe('progress', () => {
  it('is the change in percent since the first training day with up to four days', () => {
    const data = build(
      [
        exercise('alice', [
          entry('2025-12-01', { weight: 50 }),
          entry('2026-01-10', { weight: 80 }),
          entry('2026-01-15', { weight: 100 }),
          entry('2026-01-20', { weight: 60 }),
        ]),
        exercise('bob', [entry('2026-01-15', { weight: 200 })]),
      ],
      'progress'
    )

    expect(values(data)).toEqual([
      ['2026-01-10', { alice: 0 }],
      ['2026-01-15', { alice: 25, bob: 0 }],
      ['2026-01-20', { alice: -25 }],
    ])
  })
})

describe('progress over many training days', () => {
  it('starts from the best result of the first third, like the change in the summary', () => {
    const weights = [60, 100, 90, 150, 70, 80, 105, 120, 75]
    const alice = exercise(
      'alice',
      weights.map((weight, i) => entry(`2026-01-${10 + i}`, { weight }))
    )

    const progress = build([alice], 'progress').rows.map((row) => row.points.alice?.value)

    expect(progress[0]).toBeCloseTo(-40)
    expect(progress[1]).toBe(0)
    expect(progress[7]).toBeCloseTo(20)
    expect(progress[7]).toBeCloseTo(buildSummary(alice, 'e1rm', 30, TODAY)!.change!.percent)
  })
})

describe('weekly volume', () => {
  it('sums each week from Monday and keeps weeks without training as gaps', () => {
    const data = build(
      [
        exercise('alice', [
          entry('2026-01-12', { weight: 100, reps: 5, sets: 2 }),
          entry('2026-01-18', { weight: 50, reps: 10 }),
          entry('2026-01-26', { weight: 80, reps: 5 }),
        ]),
      ],
      'volume',
      { period: 14 }
    )

    expect(values(data)).toEqual([
      ['2026-01-12', { alice: 1500 }],
      ['2026-01-19', {}],
      ['2026-01-26', { alice: 400 }],
    ])
  })

  it('shows the first week in full, even when the period starts in the middle of it', () => {
    // The period of 14 days starts on Saturday, 17 January
    const data = build(
      [
        exercise('alice', [
          entry('2026-01-11', { weight: 100, reps: 1 }),
          entry('2026-01-12', { weight: 60, reps: 1 }),
        ]),
      ],
      'volume',
      { period: 14 }
    )

    expect(data.domain[0]).toBe(day('2026-01-12'))
    expect(values(data)[0]).toEqual(['2026-01-12', { alice: 60 }])
  })

  it('skips entries without reps', () => {
    const data = build([exercise('alice', [entry('2026-01-20', { weight: 100 })])], 'volume')

    expect(data.series).toEqual([])
  })
})

describe('axis', () => {
  it('has rows at both ends without data, because Recharts needs some', () => {
    const data = build([], 'max')

    expect(values(data)).toEqual([
      ['2026-01-01', {}],
      ['2026-01-30', {}],
    ])
  })

  it.each([7, 14, 30, 90, 180, 365])('has a few even ticks ending today for %i days', (period) => {
    const { ticks, domain } = build([], 'max', { period })
    const steps = new Set(ticks.slice(1).map((tick, i) => tick - ticks[i]))

    expect(ticks[ticks.length - 1]).toBe(TODAY)
    expect(ticks[0]).toBeGreaterThanOrEqual(domain[0])
    expect(ticks.length).toBeGreaterThanOrEqual(5)
    expect(ticks.length).toBeLessThanOrEqual(7)
    expect(steps.size).toBe(1)
  })
})

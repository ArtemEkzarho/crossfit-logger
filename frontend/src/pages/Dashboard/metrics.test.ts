import { describe, expect, it } from 'vitest'
import {
  dayOf,
  getAvailableMetrics,
  getDailyBest,
  getEntryVolume,
  getPeriodStart,
  getRecord,
  getScore,
  resolveMetric,
  scoreEntry,
} from './metrics'
import { day, entry } from './testData'

const DATE = '2026-01-15'

describe('bodyweight exercise with added weight', () => {
  const plain = entry(DATE, { reps: 15 })
  const weighted = entry(DATE, { reps: 5, weight: 20 })

  it('is left out of the best reps, but counts in the volume', () => {
    expect(scoreEntry(weighted, 'reps')).toBeNull()
    expect(getDailyBest([weighted, plain], 'reps')).toMatchObject([[day(DATE), { value: 15 }]])
    expect(getEntryVolume(weighted, 'Pull Up')).toBe(5)
  })
})

describe('available metrics', () => {
  it('have no estimated 1RM for bodyweight exercises', () => {
    expect(getAvailableMetrics('Back Squat')).toEqual(['e1rm', 'max', 'volume', 'progress'])
    expect(getAvailableMetrics('Pull Up')).toEqual(['max', 'volume', 'progress'])
  })

  it('fall back to max when the selected one is not available', () => {
    expect(resolveMetric('e1rm', 'Pull Up')).toBe('max')
    expect(resolveMetric('e1rm', 'Back Squat')).toBe('e1rm')
    expect(resolveMetric('volume', 'Pull Up')).toBe('volume')
  })
})

describe('getScore', () => {
  it.each([
    ['e1rm', 'Back Squat', 'e1rm'],
    ['max', 'Back Squat', 'weight'],
    ['progress', 'Back Squat', 'e1rm'],
    ['max', 'Pull Up', 'reps'],
    ['progress', 'Pull Up', 'reps'],
  ] as const)('scores %s of %s by %s', (metric, name, score) => {
    expect(getScore(metric, name)).toBe(score)
  })
})

describe('scoreEntry', () => {
  it.each([
    ['a single is the 1RM itself', { weight: 100, reps: 1 }, 100, undefined],
    ['without reps the weight is the lower bound', { weight: 100 }, 100, undefined],
    ['5 reps', { weight: 90, reps: 5 }, 105, false],
    ['10 reps are still reliable', { weight: 90, reps: 10 }, 120, false],
    ['11 reps are rough', { weight: 90, reps: 11 }, 123, true],
    ['sets do not matter', { weight: 90, reps: 5, sets: 5 }, 105, false],
  ])('estimates the 1RM with the Epley formula: %s', (_case, fields, value, isRough) => {
    const point = scoreEntry(entry(DATE, fields), 'e1rm')

    expect(point?.value).toBeCloseTo(value)
    expect(point?.isRough).toBe(isRough)
  })

  it('uses the plain weight or reps for the other scores', () => {
    const e = entry(DATE, { weight: 90, reps: 5 })

    expect(scoreEntry(e, 'weight')).toEqual({ value: 90, entry: e })
    const pushUps = entry(DATE, { reps: 5 })
    expect(scoreEntry(pushUps, 'reps')).toEqual({ value: 5, entry: pushUps })
  })

  it('returns null when the needed value is missing', () => {
    expect(scoreEntry(entry(DATE, { reps: 5 }), 'e1rm')).toBeNull()
    expect(scoreEntry(entry(DATE, { reps: 5 }), 'weight')).toBeNull()
    expect(scoreEntry(entry(DATE, { weight: 90 }), 'reps')).toBeNull()
  })
})

describe('getEntryVolume', () => {
  it.each([
    ['weight × reps × sets', 'Back Squat', { weight: 80, reps: 5, sets: 3 }, 1200],
    ['one set by default', 'Back Squat', { weight: 80, reps: 5 }, 400],
    ['unknown without reps', 'Back Squat', { weight: 80, sets: 3 }, null],
    ['unknown without weight', 'Back Squat', { reps: 5, sets: 3 }, null],
    ['reps × sets for bodyweight', 'Pull Up', { reps: 10, sets: 3 }, 30],
    ['ignores weight for bodyweight', 'Pull Up', { reps: 10, weight: 20 }, 10],
  ] as const)('is %s', (_case, name, fields, volume) => {
    expect(getEntryVolume(entry(DATE, fields), name)).toBe(volume)
  })
})

describe('days', () => {
  it('drops the time of older entries saved with one', () => {
    expect(dayOf({ _id: '1', date: '2026-01-15T21:30:00.000Z' })).toBe(day('2026-01-15'))
  })

  it('counts today as a day of the period', () => {
    expect(getPeriodStart(day('2026-01-30'), 30)).toBe(day('2026-01-01'))
    expect(getPeriodStart(day('2026-01-30'), 1)).toBe(day('2026-01-30'))
  })
})

describe('getDailyBest', () => {
  it('keeps the best result of each day in chronological order', () => {
    const best = getDailyBest(
      [
        entry('2026-01-20', { weight: 70 }),
        entry('2026-01-10', { weight: 80 }),
        entry('2026-01-10', { weight: 95 }),
        entry('2026-01-10', { weight: 90 }),
      ],
      'weight'
    )

    expect(best.map(([d, point]) => [d, point.value])).toEqual([
      [day('2026-01-10'), 95],
      [day('2026-01-20'), 70],
    ])
  })

  it('compares estimated 1RM, not weight', () => {
    const [[, point]] = getDailyBest(
      [entry(DATE, { weight: 100, reps: 1 }), entry(DATE, { weight: 90, reps: 5 })],
      'e1rm'
    )

    expect(point.entry?.weight).toBe(90)
  })

  it('skips entries that cannot be scored', () => {
    expect(getDailyBest([entry(DATE, { weight: 90 })], 'reps')).toEqual([])
  })
})

describe('getRecord', () => {
  it('is the best result, on a tie the first one', () => {
    const best = getDailyBest(
      [
        entry('2026-01-10', { weight: 80 }),
        entry('2026-01-12', { weight: 100 }),
        entry('2026-01-14', { weight: 100 }),
        entry('2026-01-16', { weight: 90 }),
      ],
      'weight'
    )

    expect(getRecord(best)).toMatchObject({ day: day('2026-01-12'), point: { value: 100 } })
  })

  it('is null without results', () => {
    expect(getRecord([])).toBeNull()
  })
})

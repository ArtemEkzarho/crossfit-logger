import { describe, expect, it } from 'vitest'
import {
  getNewRepRecord,
  getOneRepMax,
  getRepRecords,
  getWorkingWeights,
  type OneRepMax,
} from './records'
import { entry, exercise } from './testData'

const TODAY = Date.parse('2026-06-30')

/** [reps, weight, day, is estimated] */
const summary = (records: ReturnType<typeof getRepRecords>) =>
  records?.map(({ reps, weight, entry }) => [reps, weight, entry?.date.slice(0, 10) ?? '≈'])

describe('rep records', () => {
  it('are the biggest weight lifted at least that many times', () => {
    const squat = exercise('Back Squat', [
      entry('2026-06-01', { weight: 95, reps: 3 }),
      entry('2026-06-05', { weight: 100, reps: 5 }),
      entry('2026-06-10', { weight: 110, reps: 1 }),
      entry('2026-06-12', { weight: 70, reps: 12 }),
    ])

    expect(summary(getRepRecords(squat, TODAY))).toEqual([
      [1, 110, '2026-06-10'],
      [3, 100, '2026-06-05'],
      [5, 100, '2026-06-05'],
      [10, 70, '2026-06-12'],
    ])
  })

  it('are estimated where nothing was lifted that many times', () => {
    // 1RM of 120, so 120 / 1.1 = 109.1, 120 / (1 + 5/30) = 102.9 and 120 / (1 + 10/30) = 90
    const squat = exercise('Back Squat', [entry('2026-06-10', { weight: 120, reps: 1 })])

    expect(summary(getRepRecords(squat, TODAY))).toEqual([
      [1, 120, '2026-06-10'],
      [3, 110, '≈'],
      [5, 102.5, '≈'],
      [10, 90, '≈'],
    ])
  })

  it('count an entry without reps as one, and belong to the day of the first success', () => {
    const squat = exercise('Back Squat', [
      entry('2026-06-20', { weight: 100, reps: 1 }),
      entry('2026-06-10', { weight: 100 }),
    ])

    expect(summary(getRepRecords(squat, TODAY))?.[0]).toEqual([1, 100, '2026-06-10'])
  })

  it('of a bodyweight exercise are about added weight and never estimated', () => {
    const pullUp = exercise('Pull Up', [
      entry('2026-06-01', { reps: 15 }),
      entry('2026-06-05', { reps: 5, weight: 10 }),
      entry('2026-06-10', { reps: 1, weight: 25 }),
    ])

    expect(getRepRecords(pullUp, TODAY)?.map(({ reps, weight }) => [reps, weight])).toEqual([
      [1, 25],
      [3, 10],
      [5, 10],
      [10, null],
    ])
  })

  it('do not exist without weights', () => {
    const plain = exercise('Pull Up', [entry('2026-06-01', { reps: 15 })])

    expect(getRepRecords(plain, TODAY)).toBeNull()
    expect(getRepRecords(exercise('Back Squat'), TODAY)).toBeNull()
  })
})

describe('one rep max', () => {
  const of = (...entries: ReturnType<typeof entry>[]) =>
    getOneRepMax(exercise('Back Squat', entries), TODAY)

  it('is the best estimate of the last 90 days', () => {
    const max = of(
      // The first day of the period is 2 April
      entry('2026-04-01', { weight: 200, reps: 1 }),
      entry('2026-04-02', { weight: 90, reps: 10 }),
      entry('2026-06-05', { weight: 100, reps: 5 })
    )

    // 90 × (1 + 10/30)
    expect(max?.value).toBeCloseTo(120)
    expect(max).toMatchObject({ isRecent: true, isRough: false })
  })

  it('is taken from all time when there is nothing recent', () => {
    expect(of(entry('2025-01-01', { weight: 90, reps: 10 }))).toMatchObject({
      isRecent: false,
      isRough: false,
    })
  })

  it('uses more than 10 reps only when there is nothing better, and says so', () => {
    const long = entry('2026-06-01', { weight: 60, reps: 30 })

    // 60 × 2
    expect(of(long)).toEqual({ value: 120, isRecent: true, isRough: true })
    expect(of(long, entry('2026-06-02', { weight: 100, reps: 1 }))).toEqual({
      value: 100,
      isRecent: true,
      isRough: false,
    })
  })

  it('is never below a weight that was lifted', () => {
    expect(
      of(
        entry('2026-06-01', { weight: 100, reps: 12 }),
        entry('2026-06-02', { weight: 50, reps: 3 })
      )?.value
    ).toBe(100)
  })

  it('does not exist for bodyweight exercises or without entries', () => {
    const pullUp = exercise('Pull Up', [entry('2026-06-01', { reps: 5, weight: 20 })])

    expect(getOneRepMax(pullUp, TODAY)).toBeNull()
    expect(of()).toBeNull()
  })
})

it('working weights can be loaded with plates and tell how many reps to expect', () => {
  const max = { value: 100 * (1 + 5 / 30) } as OneRepMax

  const weights = getWorkingWeights(max).map(({ percent, weight, reps }) => [percent, weight, reps])
  expect(weights[0]).toEqual([50, 57.5, null])
  expect(weights).toContainEqual([75, 87.5, 10])
  expect(weights).toContainEqual([85, 100, 5])
  expect(weights[weights.length - 1]).toEqual([95, 110, 1])
  expect(weights).toHaveLength(10)
})

describe('new rep record', () => {
  const squat = exercise('Back Squat', [
    entry('2026-06-01', { weight: 90, reps: 5 }),
    entry('2026-06-02', { weight: 120, reps: 1 }),
  ])
  const after = (...saved: { weight?: number; reps?: number }[]) =>
    getNewRepRecord(squat, 'Back Squat', saved)

  it('tells the lowest number of reps improved', () => {
    expect(after({ weight: 95, reps: 5 })).toEqual({ reps: 3, value: 95, difference: 5 })
    expect(after({ weight: 95, reps: 4 }, { weight: 92.5, reps: 5 })?.reps).toBe(3)
  })

  it('is about 5 reps when 3 were not improved', () => {
    const strong = exercise('Back Squat', [
      ...squat.weightHistory,
      entry('2026-06-03', { weight: 110, reps: 3 }),
    ])

    expect(getNewRepRecord(strong, 'Back Squat', [{ weight: 95, reps: 5 }])).toEqual({
      reps: 5,
      value: 95,
      difference: 5,
    })
  })

  it('is not there for a repeated result or the first one with that many reps', () => {
    expect(after({ weight: 90, reps: 5 })).toBeNull()
    expect(after({ weight: 60, reps: 10 })).toBeNull()
    expect(getNewRepRecord(undefined, 'Back Squat', [{ weight: 90, reps: 5 }])).toBeNull()
  })

  it('is about added weight for a bodyweight exercise', () => {
    const pullUp = exercise('Pull Up', [
      entry('2026-06-01', { reps: 15 }),
      entry('2026-06-02', { reps: 5, weight: 10 }),
    ])

    expect(getNewRepRecord(pullUp, 'Pull Up', [{ reps: 5, weight: 15 }])).toEqual({
      reps: 1,
      value: 15,
      difference: 5,
    })
    expect(getNewRepRecord(pullUp, 'Pull Up', [{ reps: 12 }])).toBeNull()
  })
})

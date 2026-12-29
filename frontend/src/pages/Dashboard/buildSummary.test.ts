import { describe, expect, it } from 'vitest'
import { buildSummary, buildVolumeSummary } from './buildSummary'
import { day, entry, exercise } from './testData'

const TODAY = day('2026-01-30')

describe('buildSummary', () => {
  it('summarises the results of the period', () => {
    const summary = buildSummary(
      exercise('alice', [
        entry('2025-12-31', { weight: 50 }),
        entry('2026-01-01', { weight: 80 }),
        entry('2026-01-15', { weight: 110 }),
        entry('2026-01-20', { weight: 100 }),
      ]),
      'weight',
      30,
      TODAY
    )

    expect(summary).toMatchObject({
      record: { day: day('2026-01-15'), point: { value: 110 } },
      daysSinceRecord: 15,
      change: { from: day('2026-01-01'), to: day('2026-01-20'), value: 20, percent: 25 },
      trainingDays: 3,
    })
  })

  it('compares the best of the last third of training days with the best of the first third', () => {
    // An easy first and last day must not decide the result
    const weights = [60, 100, 90, 150, 70, 80, 105, 120, 75]
    const summary = buildSummary(
      exercise(
        'alice',
        weights.map((weight, i) => entry(`2026-01-${10 + i}`, { weight }))
      ),
      'weight',
      30,
      TODAY
    )

    expect(summary?.change).toEqual({
      from: day('2026-01-11'),
      to: day('2026-01-17'),
      value: 20,
      percent: 20,
    })
  })

  it.each([
    { weights: [100, 110], change: 10 },
    { weights: [100, 150, 110], change: 10 },
    { weights: [100, 150, 160, 110], change: 10 },
    { weights: [100, 120, 200, 140, 130], change: 20 },
  ])('never counts a day in both thirds: $weights', ({ weights, change }) => {
    const summary = buildSummary(
      exercise(
        'alice',
        weights.map((weight, i) => entry(`2026-01-${10 + i}`, { weight }))
      ),
      'weight',
      30,
      TODAY
    )

    expect(summary?.change?.value).toBe(change)
  })

  it('takes the record from outside the period', () => {
    const summary = buildSummary(
      exercise('alice', [
        entry('2025-01-30', { weight: 120 }),
        entry('2026-01-20', { weight: 100 }),
      ]),
      'weight',
      30,
      TODAY
    )

    expect(summary?.record.point.value).toBe(120)
    expect(summary?.daysSinceRecord).toBe(365)
    expect(summary?.trainingDays).toBe(1)
  })

  it('has no change with a single training day', () => {
    const summary = buildSummary(
      exercise('alice', [
        entry('2026-01-20', { weight: 80 }),
        entry('2026-01-20', { weight: 100 }),
      ]),
      'weight',
      30,
      TODAY
    )

    expect(summary?.change).toBeNull()
    expect(summary?.trainingDays).toBe(1)
  })

  it('shows a decline as a negative change', () => {
    const summary = buildSummary(
      exercise('alice', [
        entry('2026-01-10', { weight: 100 }),
        entry('2026-01-20', { weight: 90 }),
      ]),
      'weight',
      30,
      TODAY
    )

    expect(summary?.change).toMatchObject({ value: -10, percent: -10 })
  })

  it('counts training days without a score, such as entries without reps', () => {
    const summary = buildSummary(
      exercise('alice', [entry('2026-01-10', { reps: 5 }), entry('2026-01-20', { weight: 90 })]),
      'weight',
      30,
      TODAY
    )

    expect(summary?.trainingDays).toBe(2)
  })

  it('does not count negative days for a record dated in the future', () => {
    const summary = buildSummary(
      exercise('alice', [entry('2026-02-05', { weight: 100 })]),
      'weight',
      30,
      TODAY
    )

    expect(summary?.daysSinceRecord).toBe(0)
  })

  it('is null without results', () => {
    expect(buildSummary(exercise('alice', []), 'weight', 30, TODAY)).toBeNull()
  })
})

describe('buildVolumeSummary', () => {
  // TODAY is a Friday; its week starts on 26 January
  const volume = (date: string, reps: number) => entry(date, { weight: 100, reps })
  const build = (history: ReturnType<typeof entry>[], period = 30) =>
    buildVolumeSummary(exercise('alice', history), period, TODAY)

  it('gives this week, the average of full weeks, the biggest week and training days', () => {
    const summary = build([
      volume('2026-01-05', 10),
      volume('2026-01-07', 5),
      volume('2026-01-12', 9),
      // No training in the week of 19 January
      volume('2026-01-26', 4),
      volume('2026-01-30', 2),
    ])

    expect(summary).toEqual({
      thisWeek: 600,
      // (1500 + 900 + 0) / 3
      average: 800,
      biggest: { week: day('2026-01-05'), value: 1500 },
      trainingDays: 5,
    })
  })

  it('counts empty weeks from the start of the period when training began before it', () => {
    // The period of 14 days starts on 17 January, so its first week starts on the 12th
    const summary = build([volume('2025-06-02', 50), volume('2026-01-13', 8)], 14)

    expect(summary).toEqual({
      thisWeek: 0,
      average: 400,
      biggest: { week: day('2025-06-02'), value: 5000 },
      trainingDays: 0,
    })
  })

  it('has no average before the first full week, but this week can be the biggest', () => {
    expect(build([volume('2026-01-27', 5)])).toEqual({
      thisWeek: 500,
      average: null,
      biggest: { week: day('2026-01-26'), value: 500 },
      trainingDays: 1,
    })
  })

  it('has no biggest week when no entry has reps', () => {
    expect(build([entry('2026-01-06', { weight: 100 })])).toEqual({
      thisWeek: 0,
      average: null,
      biggest: null,
      trainingDays: 1,
    })
  })

  it('is null without entries', () => {
    expect(build([])).toBeNull()
  })
})

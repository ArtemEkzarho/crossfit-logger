import { describe, expect, it } from 'vitest'
import { buildSummary } from './buildSummary'
import { day, entry, exercise } from './testData'

const TODAY = day('2026-01-30')

describe('buildSummary', () => {
  it('compares the last training day with the first one in the period', () => {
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

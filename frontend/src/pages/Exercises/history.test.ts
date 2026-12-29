import { describe, expect, it } from 'vitest'
import { getMaxAddedWeight, getMaxValue } from '../../types/exercise'
import { getExerciseOptions, getLastSession, getNewRecord, groupByDay } from './history'
import { entry, exercise } from './testData'

describe('history by days', () => {
  const entries = [
    entry('2026-01-10', { weight: 80 }),
    entry('2026-01-10', { weight: 90 }),
    entry('2026-01-20', { weight: 100 }),
    // Logged later for an earlier day
    entry('2026-01-05', { weight: 70 }),
  ]

  it('goes from the newest day, keeping the order of sets', () => {
    const days = groupByDay(entries).map(({ day, entries }) => [day, entries.map((e) => e.weight)])

    expect(days).toEqual([
      ['2026-01-20', [100]],
      ['2026-01-10', [80, 90]],
      ['2026-01-05', [70]],
    ])
  })

  it('has the newest day as the last session, not the last added entry', () => {
    expect(getLastSession(exercise('Back Squat', entries))?.day).toBe('2026-01-20')
    expect(getLastSession(exercise('Back Squat'))).toBeNull()
    expect(getLastSession(undefined)).toBeNull()
  })
})

describe('record', () => {
  const pullUps = exercise('Pull Up', [
    entry('2026-01-10', { reps: 12 }),
    entry('2026-01-11', { reps: 15, weight: 5 }),
    entry('2026-01-12', { reps: 5, weight: 20 }),
  ])

  it('of a bodyweight exercise does not count sets with added weight', () => {
    expect(getMaxValue(pullUps)).toBe(12)
    expect(getMaxAddedWeight(pullUps)).toBe(20)
  })

  it('has no added weight for a barbell exercise', () => {
    const squat = exercise('Back Squat', [entry('2026-01-10', { weight: 80 })])

    expect(getMaxValue(squat)).toBe(80)
    expect(getMaxAddedWeight(squat)).toBeUndefined()
  })

  const squat = exercise('Back Squat', [entry('2026-01-10', { weight: 100, reps: 1 })])

  it('is new when the best of the saved sets beats all earlier ones', () => {
    expect(getNewRecord(squat, 'Back Squat', [{ weight: 95 }, { weight: 105 }])).toEqual({
      value: 105,
      difference: 5,
    })
    expect(getNewRecord(pullUps, 'Pull Up', [{ reps: 13 }])).toEqual({ value: 13, difference: 1 })
  })

  it('is not new when repeated, for the first entry or with added weight', () => {
    expect(getNewRecord(squat, 'Back Squat', [{ weight: 100, reps: 5 }])).toBeNull()
    expect(getNewRecord(undefined, 'Back Squat', [{ weight: 100 }])).toBeNull()
    expect(getNewRecord(pullUps, 'Pull Up', [{ reps: 20, weight: 10 }])).toBeNull()
  })
})

describe('choosing an exercise', () => {
  const on = (day: string) => [entry(day, { weight: 50, reps: 5 })]

  it('offers the last 5 used ones first, then the rest by kind, each once', () => {
    const options = getExerciseOptions([
      exercise('Deadlift', on('2026-01-01')),
      exercise('Pull Up', on('2026-01-09')),
      exercise('Back Squat', on('2026-01-03')),
      exercise('Snatch', on('2026-01-04')),
      exercise('Burpee', on('2026-01-05')),
      exercise('Thruster', on('2026-01-06')),
      // All entries were deleted
      exercise('Bench Press'),
    ])

    expect(options.filter((o) => o.group === 'recent').map((o) => o.name)).toEqual([
      'Pull Up',
      'Thruster',
      'Burpee',
      'Snatch',
      'Back Squat',
    ])
    expect(options).toHaveLength(27)
    expect(new Set(options.map((o) => o.name)).size).toBe(27)
    expect(options.find((o) => o.name === 'Deadlift')?.group).toBe('weight')
    expect(options.find((o) => o.name === 'Push Up')?.group).toBe('reps')
    const groups = options.map((o) => o.group)
    expect(groups.lastIndexOf('weight')).toBeLessThan(groups.indexOf('reps'))
  })
})

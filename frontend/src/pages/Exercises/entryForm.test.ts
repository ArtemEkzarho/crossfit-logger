import { describe, expect, it } from 'vitest'
import {
  addRow,
  emptyForm,
  fillFromSession,
  getRowErrors,
  isFormDirty,
  isFormValid,
  roundToPlates,
  stepValue,
  toEntries,
  toUpdateData,
  type EntryForm,
  type SetRow,
} from './entryForm'
import { entry } from './testData'

const row = (fields: Partial<SetRow> = {}): SetRow => ({
  id: 1,
  weight: '80',
  reps: '5',
  sets: '3',
  ...fields,
})
const form = (rows: SetRow[], fields: Partial<EntryForm> = {}): EntryForm => ({
  name: 'Back Squat',
  date: '2026-01-15',
  notes: '',
  rows,
  ...fields,
})

describe('checking a set of a barbell exercise', () => {
  it.each([
    ['whole numbers', {}],
    ['fractional weight', { weight: '61.25' }],
    ['fractional weight with a comma', { weight: '61,25' }],
    ['no sets', { sets: '' }],
    ['the limits', { weight: '300', reps: '500', sets: '10' }],
  ])('accepts %s', (_case, fields) => {
    expect(getRowErrors(row(fields), 'weight')).toEqual({})
  })

  it.each([
    [{ weight: '' }, { weight: 'required' }],
    [{ weight: '0' }, { weight: 'range' }],
    [{ weight: '301' }, { weight: 'range' }],
    [{ weight: 'abc' }, { weight: 'range' }],
    [{ reps: '' }, { reps: 'required' }],
    [{ reps: '501' }, { reps: 'range' }],
    [{ reps: '5.5' }, { reps: 'whole' }],
    [{ sets: '20' }, { sets: 'range' }],
    [
      { weight: '', sets: '0' },
      { weight: 'required', sets: 'range' },
    ],
  ])('finds a problem in %j', (fields, errors) => {
    expect(getRowErrors(row(fields), 'weight')).toEqual(errors)
  })

  it('allows an old entry to stay without reps', () => {
    expect(getRowErrors(row({ reps: '' }), 'weight', { isRepsOptional: true })).toEqual({})
  })
})

describe('checking a set of a bodyweight exercise', () => {
  it('needs reps, while added weight is optional', () => {
    expect(getRowErrors(row({ weight: '' }), 'reps')).toEqual({})
    expect(getRowErrors(row({ weight: '20' }), 'reps')).toEqual({})
    expect(getRowErrors(row({ weight: '0' }), 'reps')).toEqual({ weight: 'range' })
    expect(getRowErrors(row({ reps: '' }), 'reps', { isRepsOptional: true })).toEqual({
      reps: 'required',
    })
  })
})

describe('checking the form', () => {
  it('needs an exercise, a date and every set to be right', () => {
    expect(isFormValid(form([row(), row({ id: 2 })]))).toBe(true)
    expect(isFormValid(form([row(), row({ id: 2, reps: '' })]))).toBe(false)
    expect(isFormValid(form([row()], { name: '' }))).toBe(false)
    expect(isFormValid(form([row()], { date: '' }))).toBe(false)
  })
})

describe('saving', () => {
  it('makes an entry of every set, with the notes on the first one', () => {
    const rows = [row({ weight: '82,5' }), row({ id: 2, weight: '90', reps: '3', sets: '' })]

    expect(toEntries(form(rows, { notes: ' easy ' }))).toEqual([
      { weight: 82.5, reps: 5, sets: 3, notes: 'easy', date: '2026-01-15' },
      { weight: 90, reps: 3, date: '2026-01-15' },
    ])
  })

  it('sends null for fields cleared in an existing entry, so the server removes them', () => {
    const cleared = form([row({ reps: '', sets: '' })], { notes: ' ' })

    expect(toUpdateData(cleared)).toEqual({
      weight: 80,
      reps: null,
      sets: null,
      notes: null,
      date: '2026-01-15',
    })
  })

  it('can remove added weight from a bodyweight exercise', () => {
    expect(toUpdateData(form([row({ weight: '' })], { name: 'Pull Up' }))).toMatchObject({
      weight: null,
      reps: 5,
    })
  })
})

describe('sets', () => {
  it('a new one copies the previous one', () => {
    const rows = addRow([row(), row({ id: 7, weight: '90' })])

    expect(rows).toHaveLength(3)
    expect(rows[2]).toMatchObject({ weight: '90', reps: '5', sets: '3' })
    expect(new Set(rows.map(({ id }) => id)).size).toBe(3)
  })

  it('can be repeated from the last time, without the notes', () => {
    const today = form([row({ weight: '1' })], { notes: 'today' })
    const filled = fillFromSession(today, [
      entry('2026-01-10', { weight: 80, reps: 5, notes: 'then' }),
      entry('2026-01-10', { weight: 90, reps: 3, sets: 2 }),
    ])

    expect(filled).toMatchObject({ name: 'Back Squat', date: '2026-01-15', notes: 'today' })
    expect(filled.rows).toMatchObject([
      { weight: '80', reps: '5', sets: '' },
      { weight: '90', reps: '3', sets: '2' },
    ])
  })

  it('are repeated up to the most that can be saved at once', () => {
    const many = Array.from({ length: 14 }, () => entry('2026-01-10', { weight: 80, reps: 5 }))

    expect(fillFromSession(form([row()]), many).rows).toHaveLength(10)
  })
})

describe('buttons', () => {
  it.each([
    ['weight', '80', 1, '82.5'],
    ['weight', '80', -1, '77.5'],
    ['weight', '61,25', 1, '62.5'],
    ['weight', '1', -1, '1'],
    ['weight', '', 1, '20'],
    ['reps', '5', 1, '6'],
    ['reps', '', 1, '1'],
    ['sets', '10', 1, '10'],
    ['sets', 'abc', 1, '1'],
  ] as const)('%s %j in direction %i gives %j', (field, text, direction, expected) => {
    expect(stepValue(field, text, direction)).toBe(expected)
  })
})

it('added weight starts from the smallest plates', () => {
  expect(stepValue('weight', '', 1, 'reps')).toBe('2.5')
})

it.each([
  [82.4, 82.5],
  [81, 80],
  [100, 100],
  [1, 2.5],
])('%d kg is loaded as %d kg', (weight, expected) => {
  expect(roundToPlates(weight)).toBe(expected)
})

describe('unsaved data', () => {
  const initial = emptyForm('Back Squat')

  it('is anything typed, but not the chosen exercise or date', () => {
    expect(isFormDirty(initial, initial)).toBe(false)
    expect(isFormDirty({ ...initial, name: 'Deadlift', date: '2026-01-01' }, initial)).toBe(false)
    expect(isFormDirty({ ...initial, notes: 'x' }, initial)).toBe(true)
    expect(isFormDirty({ ...initial, rows: [{ ...initial.rows[0], reps: '5' }] }, initial)).toBe(
      true
    )
  })
})

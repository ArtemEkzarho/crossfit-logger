import { describe, expect, it } from 'vitest'
import { toUpdateData } from './toUpdateData'

const form = {
  entryId: '1',
  weight: '82.5',
  reps: '5',
  sets: '3',
  notes: 'ok',
  date: '2026-01-15',
}

describe('toUpdateData', () => {
  it('converts the form to numbers', () => {
    expect(toUpdateData(form, 'weight')).toEqual({
      weight: 82.5,
      reps: 5,
      sets: 3,
      notes: 'ok',
      date: '2026-01-15',
    })
  })

  it('sends null for cleared fields, so the server removes them', () => {
    expect(toUpdateData({ ...form, reps: '', sets: '', notes: ' ' }, 'weight')).toMatchObject({
      reps: null,
      sets: null,
      notes: null,
    })
  })

  it('does not send weight for a bodyweight exercise', () => {
    expect(toUpdateData(form, 'reps').weight).toBeUndefined()
  })
})

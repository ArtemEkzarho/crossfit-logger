import { describe, expect, it } from 'vitest'
import { stepNumber } from '../../utils/step'
import { cleanDigits, parseSetting } from './settings'

const WORK = { min: 5, max: 300, step: 5 }

describe('typing', () => {
  it.each([
    ['15', '15'],
    ['', ''],
    ['1.5', '1'],
    ['1,5', '1'],
    ['-5', ''],
    ['abc', ''],
    ['12345', '123'],
  ])('leaves whole digits only: %j', (typed, expected) => {
    expect(cleanDigits(typed, 300)).toBe(expected)
  })

  it.each([
    ['15', 15],
    // Too small or too big, possibly half-typed
    ['1', 5],
    ['0', 5],
    ['999', 300],
    ['', null],
  ])('%j sets %j', (typed, expected) => {
    expect(parseSetting(typed, WORK)).toBe(expected)
  })
})

describe('buttons', () => {
  it.each([
    [20, 1, 25],
    [20, -1, 15],
    // To the nearest round value first
    [22, 1, 25],
    [22, -1, 20],
    [5, -1, 5],
    [300, 1, 300],
  ] as const)('%i with direction %i gives %i', (value, direction, expected) => {
    expect(stepNumber(value, direction, WORK)).toBe(expected)
  })

  it('goes from the minimum of 1 to round values', () => {
    const rest = { min: 1, max: 300, step: 5 }

    expect(stepNumber(1, 1, rest)).toBe(5)
    expect(stepNumber(5, -1, rest)).toBe(1)
  })
})

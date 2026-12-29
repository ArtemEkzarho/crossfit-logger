import { clamp, type StepRange } from '../../utils/step'

export const DURATION_RANGE: StepRange = { min: 1, max: 120, step: 1 }
export const TABATA_WORK_RANGE: StepRange = { min: 5, max: 300, step: 5 }
export const TABATA_REST_RANGE: StepRange = { min: 1, max: 300, step: 5 }
export const TABATA_ROUNDS_RANGE: StepRange = { min: 1, max: 50, step: 1 }

export const isInRange = (value: unknown, { min, max }: StepRange): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max

/** What stays in the field: a whole number, no longer than the maximum */
export function cleanDigits(typed: string, max: number): string {
  return (/^\d+/.exec(typed.trim())?.[0] ?? '').slice(0, String(max).length)
}

/** The value to use for the typed text; null when the field is empty */
export function parseSetting(typed: string, range: StepRange): number | null {
  return typed === '' ? null : clamp(Number(typed), range)
}

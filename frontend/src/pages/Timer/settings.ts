export interface SettingRange {
  min: number
  max: number
  step: number
}

export const DURATION_RANGE: SettingRange = { min: 1, max: 120, step: 1 }
export const TABATA_WORK_RANGE: SettingRange = { min: 5, max: 300, step: 5 }
export const TABATA_REST_RANGE: SettingRange = { min: 1, max: 300, step: 5 }
export const TABATA_ROUNDS_RANGE: SettingRange = { min: 1, max: 50, step: 1 }

export const isInRange = (value: unknown, { min, max }: SettingRange): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max

const clamp = (value: number, { min, max }: SettingRange) => Math.min(max, Math.max(min, value))

/** What stays in the field: a whole number, no longer than the maximum */
export function cleanDigits(typed: string, max: number): string {
  return (/^\d+/.exec(typed.trim())?.[0] ?? '').slice(0, String(max).length)
}

/** The value to use for the typed text; null when the field is empty */
export function parseSetting(typed: string, range: SettingRange): number | null {
  return typed === '' ? null : clamp(Number(typed), range)
}

/** The next round value in the direction */
export function stepSetting(value: number, direction: 1 | -1, range: SettingRange): number {
  const steps = value / range.step
  const next = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1
  return clamp(next * range.step, range)
}

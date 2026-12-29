export interface StepRange {
  min: number
  max: number
  step: number
}

export const clamp = (value: number, { min, max }: StepRange) => Math.min(max, Math.max(min, value))

/** The next multiple of the step in the direction */
export function stepNumber(value: number, direction: 1 | -1, range: StepRange): number {
  const steps = value / range.step
  const next = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1
  return clamp(next * range.step, range)
}

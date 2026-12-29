import { useState } from 'react'
import StepperField from '../../components/StepperField'
import { stepNumber, type StepRange } from '../../utils/step'
import { cleanDigits, parseSetting } from './settings'

interface NumberFieldProps extends StepRange {
  label: string
  value: number
  onChange: (value: number) => void
  helperText: string
}

/** A whole number that always has a valid value, whatever is being typed */
export default function NumberField({
  label,
  value,
  onChange,
  helperText,
  ...range
}: NumberFieldProps) {
  // What is being typed may be empty or out of range, so it is kept apart from the value
  const [draft, setDraft] = useState<string | null>(null)
  const isOutOfRange = draft !== null && parseSetting(draft, range) !== Number(draft)

  const handleType = (typed: string) => {
    const digits = cleanDigits(typed, range.max)
    setDraft(digits)
    const next = parseSetting(digits, range)
    if (next !== null) onChange(next)
  }

  const handleStep = (direction: 1 | -1) => {
    setDraft(null)
    onChange(stepNumber(value, direction, range))
  }

  return (
    <StepperField
      label={label}
      value={draft ?? String(value)}
      onChange={handleType}
      onStep={handleStep}
      onBlur={() => setDraft(null)}
      isAtMin={value <= range.min}
      isAtMax={value >= range.max}
      error={isOutOfRange}
      helperText={helperText}
    />
  )
}

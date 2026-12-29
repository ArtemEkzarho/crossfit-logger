import { Add, Remove } from '@mui/icons-material'
import { IconButton, TextField } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cleanDigits, parseSetting, stepSetting, type SettingRange } from './settings'

interface NumberFieldProps extends SettingRange {
  label: string
  value: number
  onChange: (value: number) => void
  helperText: string
}

const buttonSx = { width: 44, height: 44, touchAction: 'manipulation' }

export default function NumberField({
  label,
  value,
  onChange,
  helperText,
  ...range
}: NumberFieldProps) {
  const { t } = useTranslation()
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
    onChange(stepSetting(value, direction, range))
  }

  return (
    <TextField
      label={label}
      value={draft ?? value}
      onChange={(e) => handleType(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLElement).blur()
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          handleStep(e.key === 'ArrowUp' ? 1 : -1)
        }
      }}
      error={isOutOfRange}
      helperText={helperText}
      slotProps={{
        htmlInput: {
          inputMode: 'numeric',
          enterKeyHint: 'done',
          autoComplete: 'off',
          sx: { textAlign: 'center', px: 0 },
        },
        input: {
          sx: { px: 0.25 },
          startAdornment: (
            <IconButton
              aria-label={t('timer.config.decrease', { label })}
              disabled={value <= range.min}
              onClick={() => handleStep(-1)}
              sx={buttonSx}
            >
              <Remove />
            </IconButton>
          ),
          endAdornment: (
            <IconButton
              aria-label={t('timer.config.increase', { label })}
              disabled={value >= range.max}
              onClick={() => handleStep(1)}
              sx={buttonSx}
            >
              <Add />
            </IconButton>
          ),
        },
      }}
    />
  )
}

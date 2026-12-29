import { Add, Remove } from '@mui/icons-material'
import { IconButton, TextField } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface StepperFieldProps {
  label: string
  value: string
  onChange: (text: string) => void
  onStep: (direction: 1 | -1) => void
  onBlur?: () => void
  /** Brings up the keyboard with a decimal point */
  isDecimal?: boolean
  isAtMin?: boolean
  isAtMax?: boolean
  required?: boolean
  error?: boolean
  helperText?: ReactNode
}

const buttonSx = { width: 44, height: 44, touchAction: 'manipulation' }

/** A number typed by hand or changed with big − and + buttons */
export default function StepperField({
  label,
  value,
  onChange,
  onStep,
  onBlur,
  isDecimal,
  isAtMin,
  isAtMax,
  required,
  error,
  helperText,
}: StepperFieldProps) {
  const { t } = useTranslation()

  return (
    <TextField
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={onBlur}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLElement).blur()
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          onStep(e.key === 'ArrowUp' ? 1 : -1)
        }
      }}
      required={required}
      error={error}
      helperText={helperText}
      fullWidth
      slotProps={{
        // The label stays above, because the buttons take its place
        inputLabel: { shrink: true },
        htmlInput: {
          inputMode: isDecimal ? 'decimal' : 'numeric',
          enterKeyHint: 'done',
          autoComplete: 'off',
          sx: { textAlign: 'center', px: 0 },
        },
        input: {
          sx: { px: 0.25 },
          startAdornment: (
            <IconButton
              aria-label={t('common.decrease', { label })}
              disabled={isAtMin}
              onClick={() => onStep(-1)}
              sx={buttonSx}
            >
              <Remove />
            </IconButton>
          ),
          endAdornment: (
            <IconButton
              aria-label={t('common.increase', { label })}
              disabled={isAtMax}
              onClick={() => onStep(1)}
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

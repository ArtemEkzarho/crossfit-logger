import { Close, Percent } from '@mui/icons-material'
import { Box, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import StepperField from '../../components/StepperField'
import type { ExerciseMetric } from '../../types/exercise'
import {
  RANGES,
  getRowErrors,
  parseField,
  stepValue,
  type SetField,
  type SetRow,
} from './entryForm'
import { getWorkingWeights, type OneRepMax } from './records'

interface SetRowFieldsProps {
  row: SetRow
  /** Absent when the form has one set only */
  title?: string
  metric: ExerciseMetric
  /** Weights can be picked as percentages of it */
  oneRepMax: OneRepMax | null
  isRepsOptional?: boolean
  /** Empty fields are not an error until the first attempt to save */
  showRequired: boolean
  onChange: (row: SetRow) => void
  onRemove?: () => void
}

export default function SetRowFields({
  row,
  title,
  metric,
  oneRepMax,
  isRepsOptional,
  showRequired,
  onChange,
  onRemove,
}: SetRowFieldsProps) {
  const { t, i18n } = useTranslation()
  const [percentAnchor, setPercentAnchor] = useState<HTMLElement | null>(null)
  const errors = getRowErrors(row, metric, { isRepsOptional })

  const renderField = (field: SetField, label: string, isRequired: boolean) => {
    const { min, max } = RANGES[field]
    const value = parseField(row[field])
    const error = errors[field]
    const isShown = error && (error !== 'required' || showRequired)
    return (
      <StepperField
        label={label}
        value={row[field]}
        onChange={(text) => onChange({ ...row, [field]: text })}
        onStep={(direction) =>
          onChange({ ...row, [field]: stepValue(field, row[field], direction, metric) })
        }
        isDecimal={field === 'weight'}
        isAtMin={value !== undefined && value <= min}
        isAtMax={value !== undefined && value >= max}
        required={isRequired}
        error={!!isShown}
        helperText={
          isShown
            ? t(`exercises.form.errors.${error}`, { min, max })
            : t('exercises.form.range', { min, max })
        }
      />
    )
  }

  const weight = parseField(row.weight)
  const percent = oneRepMax && weight ? Math.round((weight / oneRepMax.value) * 100) : null

  return (
    <Box>
      {(title || oneRepMax) && (
        <Stack direction="row" sx={{ alignItems: 'center', minHeight: 40, mb: 1 }}>
          <Typography variant="subtitle2" sx={{ flex: 1 }}>
            {[title, percent && t('exercises.form.percentOfMax', { percent })]
              .filter(Boolean)
              .join(' · ')}
          </Typography>
          {oneRepMax && (
            <Tooltip title={t('exercises.form.weightPercent')}>
              <IconButton
                aria-label={t('exercises.form.weightPercent')}
                color="primary"
                onClick={(e) => setPercentAnchor(e.currentTarget)}
              >
                <Percent fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {onRemove && (
            <Tooltip title={t('exercises.form.removeSet')}>
              <IconButton aria-label={t('exercises.form.removeSet')} onClick={onRemove}>
                <Close fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      )}
      <Box
        sx={{
          display: 'grid',
          // Weight on its own line on phones, so that the numbers fit between the buttons
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
          gap: 1.5,
          '& > :first-of-type': { gridColumn: { xs: '1 / -1', sm: 'auto' } },
        }}
      >
        {metric === 'weight' ? (
          <>
            {renderField('weight', t('exercises.form.weight'), true)}
            {renderField('reps', t('exercises.form.reps'), !isRepsOptional)}
            {renderField('sets', t('exercises.form.sets'), false)}
          </>
        ) : (
          <>
            {renderField('reps', t('exercises.form.reps'), true)}
            {renderField('sets', t('exercises.form.sets'), false)}
            {renderField('weight', t('exercises.form.addedWeight'), false)}
          </>
        )}
      </Box>
      {oneRepMax && (
        <Menu
          anchorEl={percentAnchor}
          open={!!percentAnchor}
          onClose={() => setPercentAnchor(null)}
        >
          {getWorkingWeights(oneRepMax).map(({ percent, weight }) => (
            <MenuItem
              key={percent}
              onClick={() => {
                onChange({ ...row, weight: String(weight) })
                setPercentAnchor(null)
              }}
            >
              {percent}% — {weight.toLocaleString(i18n.language)} {t('dashboard.unit.kg').trim()}
            </MenuItem>
          ))}
        </Menu>
      )}
    </Box>
  )
}

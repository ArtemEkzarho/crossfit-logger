import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  type SelectChangeEvent,
  Stack,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExerciseName } from '../../types/exercise'
import { EXERCISE_NAMES, getExerciseMetric } from '../../types/exercise'
import { todayISO } from '../../utils/dates'

export interface ExerciseFormData {
  name: ExerciseName | ''
  weight: string
  reps: string
  sets: string
  notes: string
  date: string
}

export const emptyForm = (): ExerciseFormData => ({
  name: '',
  weight: '',
  reps: '',
  sets: '',
  notes: '',
  date: todayISO(),
})

interface ExerciseFormDialogProps {
  open: boolean
  isSaving: boolean
  formData: ExerciseFormData
  lockedName?: ExerciseName
  maxValue?: number
  onFormChange: (field: keyof ExerciseFormData) => (e: React.ChangeEvent<HTMLInputElement>) => void
  onSelectChange: (e: SelectChangeEvent) => void
  onSubmit: () => void
  onClose: () => void
}

export default function ExerciseFormDialog({
  open,
  isSaving,
  formData,
  lockedName,
  maxValue,
  onFormChange,
  onSelectChange,
  onSubmit,
  onClose,
}: ExerciseFormDialogProps) {
  const { t } = useTranslation()
  const metric = formData.name ? getExerciseMetric(formData.name) : 'weight'
  const isReps = metric === 'reps'
  const [percentDraft, setPercentDraft] = useState('')
  const syncKey = `${open}:${formData.name}`
  const [loadedSyncKey, setLoadedSyncKey] = useState(syncKey)

  if (syncKey !== loadedSyncKey) {
    setLoadedSyncKey(syncKey)
    setPercentDraft(
      formData.weight && maxValue ? ((Number(formData.weight) / maxValue) * 100).toFixed(1) : ''
    )
  }

  const isSubmitDisabled = isReps
    ? !formData.name ||
      !formData.reps ||
      Number(formData.reps) < 1 ||
      Number(formData.reps) > 500 ||
      !formData.date ||
      isSaving
    : !formData.name ||
      !formData.weight ||
      Number(formData.weight) < 1 ||
      Number(formData.weight) > 300 ||
      !formData.date ||
      isSaving

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {t(lockedName ? 'exercises.form.title' : 'exercises.form.newTitle')}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <FormControl fullWidth required>
            <InputLabel id="exercise-name-label">{t('exercises.form.name')}</InputLabel>
            <Select
              labelId="exercise-name-label"
              value={formData.name}
              label={t('exercises.form.name')}
              onChange={onSelectChange}
              disabled={!!lockedName}
            >
              {EXERCISE_NAMES.map((name) => (
                <MenuItem key={name} value={name}>
                  {name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {!isReps && maxValue === undefined && (
            <TextField
              label={t('exercises.form.weight')}
              type="number"
              value={formData.weight}
              onChange={onFormChange('weight')}
              required
              fullWidth
              slotProps={{ htmlInput: { min: 1, max: 300 } }}
              helperText={t('exercises.form.weightHelper')}
            />
          )}
          {!isReps && maxValue !== undefined && (
            <Stack direction="row" spacing={2}>
              <TextField
                label={t('exercises.form.weight')}
                type="number"
                value={formData.weight}
                onChange={(e) => {
                  onFormChange('weight')(e as React.ChangeEvent<HTMLInputElement>)
                  const weight = e.target.value
                  setPercentDraft(weight ? ((Number(weight) / maxValue) * 100).toFixed(1) : '')
                }}
                required
                fullWidth
                slotProps={{ htmlInput: { min: 1, max: 300 } }}
                helperText={t('exercises.form.weightHelper')}
              />
              <TextField
                label={t('exercises.form.weightPercent')}
                type="number"
                value={percentDraft}
                onChange={(e) => {
                  const pct = e.target.value
                  setPercentDraft(pct)
                  const weight = pct === '' ? '' : ((Number(pct) * maxValue) / 100).toFixed(1)
                  onFormChange('weight')({
                    target: { value: weight },
                  } as React.ChangeEvent<HTMLInputElement>)
                }}
                fullWidth
                helperText={t('exercises.form.weightPercentHelper')}
              />
            </Stack>
          )}
          <TextField
            label={t('exercises.form.reps')}
            type="number"
            value={formData.reps}
            onChange={onFormChange('reps')}
            required={isReps}
            fullWidth
            slotProps={{ htmlInput: { min: 1, max: 500 } }}
            helperText={t('exercises.form.repsHelper')}
          />
          <TextField
            label={t('exercises.form.sets')}
            type="number"
            value={formData.sets}
            onChange={onFormChange('sets')}
            fullWidth
            slotProps={{ htmlInput: { min: 1, max: 10 } }}
            helperText={t('exercises.form.setsHelper')}
          />
          <TextField
            label={t('exercises.form.notes')}
            value={formData.notes}
            onChange={onFormChange('notes')}
            multiline
            rows={3}
            fullWidth
            slotProps={{ htmlInput: { maxLength: 300 } }}
            helperText={`${formData.notes.length} / 300`}
          />
          <TextField
            label={t('exercises.form.date')}
            type="date"
            value={formData.date}
            onChange={onFormChange('date')}
            fullWidth
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={onSubmit} variant="contained" disabled={isSubmitDisabled}>
          {isSaving ? t('common.saving') : t('exercises.form.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

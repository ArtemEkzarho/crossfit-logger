import { Add, Delete } from '@mui/icons-material'
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { EXERCISE_NAMES } from '../../types/exercise'
import type { WodMovement, WodType } from '../../types/wod'
import { WOD_TYPES } from '../../types/wod'
import { todayISO } from '../../utils/dates'

export interface WodFormData {
  date: string
  type: WodType
  name: string
  movements: WodMovement[]
  notes: string
}

export const emptyWodForm = (): WodFormData => ({
  date: todayISO(),
  type: 'forTime',
  name: '',
  movements: [{ name: '', reps: undefined, weight: undefined, sets: undefined }],
  notes: '',
})

interface WodFormDialogProps {
  open: boolean
  isSaving: boolean
  formData: WodFormData
  onChange: (data: WodFormData) => void
  onSubmit: () => void
  onClose: () => void
}

export default function WodFormDialog({
  open,
  isSaving,
  formData,
  onChange,
  onSubmit,
  onClose,
}: WodFormDialogProps) {
  const { t } = useTranslation()

  const set = (patch: Partial<WodFormData>) => onChange({ ...formData, ...patch })

  const updateMovement = (i: number, patch: Partial<WodMovement>) => {
    const movements = formData.movements.map((m, idx) => (idx === i ? { ...m, ...patch } : m))
    set({ movements })
  }

  const addMovement = () =>
    set({
      movements: [
        ...formData.movements,
        { name: '', reps: undefined, weight: undefined, sets: undefined },
      ],
    })

  const removeMovement = (i: number) =>
    set({ movements: formData.movements.filter((_, idx) => idx !== i) })

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t('wods.form.title')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField
              label={t('wods.form.date')}
              type="date"
              value={formData.date}
              onChange={(e) => set({ date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: 1 }}
            />
            <FormControl sx={{ flex: 1 }}>
              <InputLabel>{t('wods.form.type')}</InputLabel>
              <Select
                value={formData.type}
                label={t('wods.form.type')}
                onChange={(e) => set({ type: e.target.value as WodType })}
              >
                {WOD_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {t(`wods.types.${type}`)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <TextField
            label={t('wods.form.wodName')}
            fullWidth
            value={formData.name}
            onChange={(e) => set({ name: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            placeholder="Fran, Helen, Grace..."
          />

          <Divider />

          <Box>
            <Typography variant="subtitle2" gutterBottom>
              {t('wods.form.movements')}
            </Typography>
            <Stack spacing={1}>
              {formData.movements.map((m, i) => (
                <Stack
                  key={i}
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <Autocomplete
                    freeSolo
                    size="small"
                    options={EXERCISE_NAMES}
                    inputValue={m.name}
                    onInputChange={(_, value) => updateMovement(i, { name: value })}
                    sx={{ flex: '2 1 160px' }}
                    renderInput={(params) => (
                      <TextField {...params} label={t('wods.form.movement.name')} />
                    )}
                  />
                  <TextField
                    label={t('wods.form.movement.reps')}
                    type="number"
                    size="small"
                    value={m.reps ?? ''}
                    onChange={(e) =>
                      updateMovement(i, {
                        reps: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    slotProps={{ htmlInput: { min: 1 } }}
                    sx={{ flex: '1 1 90px' }}
                  />
                  <TextField
                    label={t('wods.form.movement.weight')}
                    type="number"
                    size="small"
                    value={m.weight ?? ''}
                    onChange={(e) =>
                      updateMovement(i, {
                        weight: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    slotProps={{ htmlInput: { min: 0 } }}
                    sx={{ flex: '1 1 90px' }}
                  />
                  <TextField
                    label={t('wods.form.movement.sets')}
                    type="number"
                    size="small"
                    value={m.sets ?? ''}
                    onChange={(e) =>
                      updateMovement(i, {
                        sets: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    slotProps={{ htmlInput: { min: 1 } }}
                    sx={{ flex: '1 1 90px' }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => removeMovement(i)}
                    disabled={formData.movements.length === 1}
                  >
                    <Delete fontSize="small" color="error" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
            <Button size="small" startIcon={<Add />} onClick={addMovement} sx={{ mt: 1 }}>
              {t('wods.form.addMovement')}
            </Button>
          </Box>

          <TextField
            label={t('wods.form.notes')}
            multiline
            rows={3}
            fullWidth
            value={formData.notes}
            onChange={(e) => set({ notes: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={onSubmit} variant="contained" disabled={isSaving || !formData.date}>
          {isSaving ? t('common.saving') : t('wods.form.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

import { Add, Replay } from '@mui/icons-material'
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Exercise } from '../../types/exercise'
import { formatCalendarDate } from '../../utils/dates'
import { getToday } from '../Dashboard/metrics'
import SetRowFields from './SetRowFields'
import {
  MAX_ROWS,
  addRow,
  fillFromSession,
  getFormMetric,
  isFormDirty,
  isFormValid,
  type EntryForm,
} from './entryForm'
import { getExerciseOptions, getLastSession } from './history'
import { getOneRepMax } from './records'
import { useEntryFormatter } from './useEntryFormatter'

interface EntryFormDialogProps {
  open: boolean
  /** Editing is about one existing entry; logging can add several */
  mode: 'log' | 'edit'
  /** What the form starts with, asked each time it opens. An exercise given here can't be changed. */
  getInitial: () => EntryForm
  /** The user's exercises, for the hints */
  exercises: Exercise[]
  isSaving: boolean
  onSubmit: (form: EntryForm) => void
  onClose: () => void
}

const NOTES_LENGTH = 300

export default function EntryFormDialog({
  open,
  mode,
  getInitial,
  exercises,
  isSaving,
  onSubmit,
  onClose,
}: EntryFormDialogProps) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const formatEntry = useEntryFormatter()

  const [form, setForm] = useState(getInitial)
  // Kept while the dialog fades out, when the parent may have reset its own state
  const [start, setStart] = useState(form)
  const [wasOpen, setWasOpen] = useState(open)
  const [showRequired, setShowRequired] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    setIsDiscardOpen(false)
    if (open) {
      const initial = getInitial()
      setForm(initial)
      setStart(initial)
      setShowRequired(false)
    }
  }

  const options = useMemo(() => getExerciseOptions(exercises), [exercises])
  const metric = getFormMetric(form)
  const exercise = exercises.find(({ name }) => name === form.name)
  const oneRepMax = exercise ? getOneRepMax(exercise, getToday()) : null
  const lastSession = mode === 'log' ? getLastSession(exercise) : null
  const isRepsOptional = mode === 'edit' && start.rows[0].reps === ''
  const isDirty = isFormDirty(form, start)

  const handleClose = (_event?: unknown, reason?: 'backdropClick' | 'escapeKeyDown') => {
    if (isSaving) return
    if (!isDirty) onClose()
    // A click outside is usually an accident
    else if (reason !== 'backdropClick') setIsDiscardOpen(true)
  }

  const handleSubmit = () => {
    if (isFormValid(form, { isRepsOptional })) onSubmit(form)
    else {
      setShowRequired(true)
      setFailedAttempts((count) => count + 1)
    }
  }

  // With several sets the field to correct may be out of sight
  useEffect(() => {
    if (failedAttempts === 0) return
    contentRef.current?.querySelector<HTMLElement>('input[aria-invalid="true"]')?.focus()
  }, [failedAttempts])

  const title =
    mode === 'edit' ? t('exerciseDetail.editDialog.title') : start.name || t('exercises.form.title')

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth fullScreen={isPhone}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent ref={contentRef}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {!start.name && (
              <Autocomplete
                options={options}
                groupBy={({ group }) => t(`exercises.form.groups.${group}`)}
                getOptionLabel={({ name }) => name}
                getOptionKey={({ name }) => name}
                isOptionEqualToValue={(a, b) => a.name === b.name}
                value={options.find(({ name }) => name === form.name) ?? null}
                onChange={(_, option) => setForm({ ...form, name: option?.name ?? '' })}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('exercises.form.name')}
                    required
                    error={showRequired && !form.name}
                    helperText={showRequired && !form.name && t('exercises.form.errors.required')}
                  />
                )}
              />
            )}

            {lastSession && (
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary">
                      {t('exercises.form.lastTime', {
                        date: formatCalendarDate(lastSession.day, i18n.language),
                      })}
                    </Typography>
                    <Typography variant="body2">
                      {lastSession.entries.map((entry) => formatEntry(entry, metric)).join(', ')}
                    </Typography>
                  </Box>
                  <Button
                    startIcon={<Replay />}
                    onClick={() => setForm(fillFromSession(form, lastSession.entries))}
                  >
                    {t('exercises.form.repeat')}
                  </Button>
                </Stack>
              </Paper>
            )}

            {form.rows.map((row, i) => (
              <SetRowFields
                key={row.id}
                row={row}
                title={
                  form.rows.length > 1 ? t('exercises.form.set', { number: i + 1 }) : undefined
                }
                metric={metric}
                oneRepMax={oneRepMax}
                isRepsOptional={isRepsOptional}
                showRequired={showRequired}
                onChange={(next) =>
                  setForm({ ...form, rows: form.rows.map((r) => (r.id === next.id ? next : r)) })
                }
                onRemove={
                  form.rows.length > 1
                    ? () => setForm({ ...form, rows: form.rows.filter((r) => r.id !== row.id) })
                    : undefined
                }
              />
            ))}

            {mode === 'log' && (
              <Button
                variant="outlined"
                startIcon={<Add />}
                disabled={form.rows.length >= MAX_ROWS}
                onClick={() => setForm({ ...form, rows: addRow(form.rows) })}
                sx={{ minHeight: 44 }}
              >
                {t('exercises.form.addSet')}
              </Button>
            )}

            <TextField
              label={t('exercises.form.date')}
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
              error={!form.date}
              helperText={!form.date && t('exercises.form.errors.required')}
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label={t('exercises.form.notes')}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              multiline
              minRows={2}
              fullWidth
              slotProps={{ htmlInput: { maxLength: NOTES_LENGTH } }}
              helperText={`${form.notes.length} / ${NOTES_LENGTH}`}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button size="large" onClick={() => handleClose()} disabled={isSaving}>
            {t('common.cancel')}
          </Button>
          <Button size="large" onClick={handleSubmit} variant="contained" disabled={isSaving}>
            {isSaving
              ? t('common.saving')
              : t(mode === 'edit' ? 'exerciseDetail.editDialog.submit' : 'exercises.form.submit')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={open && isDiscardOpen} onClose={() => setIsDiscardOpen(false)}>
        <DialogTitle>{t('exercises.form.discard.title')}</DialogTitle>
        <DialogActions>
          <Button color="error" onClick={onClose}>
            {t('exercises.form.discard.confirm')}
          </Button>
          <Button variant="contained" autoFocus onClick={() => setIsDiscardOpen(false)}>
            {t('exercises.form.discard.continue')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

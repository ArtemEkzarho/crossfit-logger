import { useTranslation } from 'react-i18next'
import { useLogEntries } from '../../api/hooks/useExercises'
import type { Exercise, ExerciseName } from '../../types/exercise'
import { getExerciseMetric } from '../../types/exercise'
import EntryFormDialog from './EntryFormDialog'
import { emptyForm, toEntries, type EntryForm } from './entryForm'
import { getNewRecord } from './history'
import { getNewRepRecord } from './records'

interface LogEntriesDialogProps {
  open: boolean
  /** Without it the user chooses the exercise in the form */
  name?: ExerciseName
  exercises: Exercise[]
  onClose: () => void
  onMessage: (message: string, severity: 'success' | 'error') => void
}

export default function LogEntriesDialog({
  open,
  name,
  exercises,
  onClose,
  onMessage,
}: LogEntriesDialogProps) {
  const { t, i18n } = useTranslation()
  const logEntries = useLogEntries()

  const handleSubmit = async (form: EntryForm) => {
    if (!form.name) return
    const entries = toEntries(form)
    const before = exercises.find((exercise) => exercise.name === form.name)
    const record = getNewRecord(before, form.name, entries)
    const repRecord = getNewRepRecord(before, form.name, entries)
    try {
      await logEntries.mutateAsync({ name: form.name, entries })
      onClose()
      const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
      const isReps = getExerciseMetric(form.name) === 'reps'
      onMessage(
        record
          ? t('exercises.newRecord', {
              value: number.format(record.value),
              unit: t(isReps ? 'dashboard.unit.reps' : 'dashboard.unit.kg').trim(),
              difference: number.format(record.difference),
            })
          : repRecord
            ? t(repRecord.reps === 1 ? 'exercises.newAddedRecord' : 'exercises.newRepRecord', {
                count: repRecord.reps,
                value: number.format(repRecord.value),
                difference: number.format(repRecord.difference),
              })
            : t('exerciseDetail.successLogged'),
        'success'
      )
    } catch (err) {
      onMessage(err instanceof Error ? err.message : 'An error occurred', 'error')
    }
  }

  return (
    <EntryFormDialog
      open={open}
      mode="log"
      getInitial={() => emptyForm(name)}
      exercises={exercises}
      isSaving={logEntries.isPending}
      onSubmit={handleSubmit}
      onClose={onClose}
    />
  )
}

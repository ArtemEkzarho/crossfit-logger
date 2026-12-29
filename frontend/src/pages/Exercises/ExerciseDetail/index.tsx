import {
  Alert,
  Box,
  CircularProgress,
  Container,
  Divider,
  Snackbar,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import {
  useDeleteExercise,
  useDeleteWeightEntry,
  useExercise,
  useUpdateWeightEntry,
} from '../../../api/hooks/useExercises'
import { useAppNavigation } from '../../../hooks/useAppNavigation'
import type { WeightEntry } from '../../../types/exercise'
import { getExerciseMetric, getMaxAddedWeight, getMaxValue } from '../../../types/exercise'
import { getToday } from '../../Dashboard/metrics'
import DeleteConfirmDialog from '../DeleteConfirmDialog'
import EntryFormDialog from '../EntryFormDialog'
import LogEntriesDialog from '../LogEntriesDialog'
import { emptyForm, formFromEntry, toUpdateData, type EntryForm } from '../entryForm'
import { getOneRepMax, getRepRecords } from '../records'
import DeleteEntryDialog from './DeleteEntryDialog'
import ExerciseDetailHeader from './ExerciseDetailHeader'
import RepRecords from './RepRecords'
import WeightHistory from './WeightHistory'

export default function ExerciseDetail() {
  const { name } = useParams<{ name: string }>()
  const { goTo, localePath } = useAppNavigation()
  const { t } = useTranslation()

  const decodedName = decodeURIComponent(name ?? '')
  const { data: exercise, isLoading, error } = useExercise(decodedName)
  const updateEntry = useUpdateWeightEntry()
  const deleteEntry = useDeleteWeightEntry()
  const deleteExercise = useDeleteExercise()

  const [logFormOpen, setLogFormOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<WeightEntry | null>(null)
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null)
  const [deleteExerciseOpen, setDeleteExerciseOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error'
  }>({ open: false, message: '', severity: 'success' })

  const showSnackbar = (message: string, severity: 'success' | 'error') =>
    setSnackbar({ open: true, message, severity })

  const handleEditSubmit = async (form: EntryForm) => {
    if (!editEntry) return
    try {
      await updateEntry.mutateAsync({
        name: decodedName,
        entryId: editEntry._id,
        data: toUpdateData(form),
      })
      showSnackbar(t('exerciseDetail.successUpdated'), 'success')
      setEditEntry(null)
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'An error occurred', 'error')
    }
  }

  const handleDeleteEntry = async () => {
    if (!deleteEntryId) return
    try {
      await deleteEntry.mutateAsync({ name: decodedName, entryId: deleteEntryId })
      showSnackbar(t('exerciseDetail.successDeleted'), 'success')
      setDeleteEntryId(null)
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'An error occurred', 'error')
    }
  }

  const handleViewDashboard = () => {
    goTo(localePath(`/dashboard?exercise=${encodeURIComponent(decodedName)}&period=90`))
  }

  const handleDeleteExercise = async () => {
    try {
      await deleteExercise.mutateAsync(decodedName)
      goTo(localePath('/exercises'))
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'An error occurred', 'error')
    }
  }

  if (isLoading) {
    return (
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '50vh',
          }}
        >
          <CircularProgress />
        </Box>
      </Container>
    )
  }

  if (error || !exercise) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ my: 4 }}>
          <ExerciseDetailHeader
            name={decodedName}
            maxValue={undefined}
            metric="weight"
            onBack={() => goTo(localePath('/exercises'))}
            onLogWeight={() => {}}
            onDelete={() => {}}
            onViewDashboard={() => {}}
          />
          <Alert severity="error">
            {error instanceof Error ? error.message : t('exerciseDetail.notFound')}
          </Alert>
        </Box>
      </Container>
    )
  }

  const metric = getExerciseMetric(exercise.name)
  const maxValue = getMaxValue(exercise)
  const today = getToday()
  const repRecords = getRepRecords(exercise, today)

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <ExerciseDetailHeader
          name={exercise.name}
          maxValue={maxValue}
          maxAddedWeight={getMaxAddedWeight(exercise)}
          oneRepMax={getOneRepMax(exercise, today)}
          metric={metric}
          onBack={() => goTo(localePath('/exercises'))}
          onLogWeight={() => setLogFormOpen(true)}
          onDelete={() => setDeleteExerciseOpen(true)}
          onViewDashboard={handleViewDashboard}
        />

        <Divider sx={{ mb: 3 }} />

        {repRecords && (
          <RepRecords
            records={repRecords}
            isAddedWeight={metric === 'reps'}
            onSelect={setEditEntry}
          />
        )}

        <Typography variant="h5" gutterBottom>
          {t('exerciseDetail.history')}
        </Typography>

        <WeightHistory
          entries={exercise.weightHistory}
          maxValue={maxValue}
          metric={metric}
          onEdit={setEditEntry}
          onDelete={setDeleteEntryId}
        />
      </Box>

      <LogEntriesDialog
        open={logFormOpen}
        name={exercise.name}
        exercises={[exercise]}
        onClose={() => setLogFormOpen(false)}
        onMessage={showSnackbar}
      />

      <EntryFormDialog
        open={!!editEntry}
        mode="edit"
        getInitial={() =>
          editEntry ? formFromEntry(exercise.name, editEntry) : emptyForm(exercise.name)
        }
        exercises={[exercise]}
        isSaving={updateEntry.isPending}
        onSubmit={handleEditSubmit}
        onClose={() => setEditEntry(null)}
      />

      <DeleteEntryDialog
        open={!!deleteEntryId}
        isDeleting={deleteEntry.isPending}
        onConfirm={handleDeleteEntry}
        onClose={() => setDeleteEntryId(null)}
      />

      <DeleteConfirmDialog
        open={deleteExerciseOpen}
        exercise={exercise}
        isDeleting={deleteExercise.isPending}
        onConfirm={handleDeleteExercise}
        onClose={() => setDeleteExerciseOpen(false)}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  )
}

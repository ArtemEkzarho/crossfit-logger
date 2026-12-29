import { Add } from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useExercises } from '../../api/hooks/useExercises'
import { useAppNavigation } from '../../hooks/useAppNavigation'
import type { ExerciseName } from '../../types/exercise'
import ExercisesTable from './ExercisesTable'
import LogEntriesDialog from './LogEntriesDialog'

export default function Exercises() {
  const { goTo, localePath } = useAppNavigation()
  const { data: exercises, isLoading, error } = useExercises()
  const { t } = useTranslation()

  const [formOpen, setFormOpen] = useState(false)
  const [formExercise, setFormExercise] = useState<ExerciseName>()
  const [snackbar, setSnackbar] = useState<{
    open: boolean
    message: string
    severity: 'success' | 'error'
  }>({
    open: false,
    message: '',
    severity: 'success',
  })

  const handleOpenForm = (name?: ExerciseName) => {
    setFormExercise(name)
    setFormOpen(true)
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

  if (error) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ my: 4 }}>
          <Alert severity="error">
            {t('exercises.error', {
              message: error instanceof Error ? error.message : 'Unknown error',
            })}
          </Alert>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            mb: 2,
          }}
        >
          <Box>
            <Typography variant="h3" component="h1" gutterBottom>
              {t('exercises.title')}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {t('exercises.subtitle')}
            </Typography>
          </Box>
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenForm()}>
            {t('exercises.addButton')}
          </Button>
        </Stack>

        <ExercisesTable
          exercises={exercises ?? []}
          onNavigate={(name) => goTo(localePath(`/exercises/${encodeURIComponent(name)}`))}
          onLog={handleOpenForm}
        />

        <LogEntriesDialog
          open={formOpen}
          name={formExercise}
          exercises={exercises ?? []}
          onClose={() => setFormOpen(false)}
          onMessage={(message, severity) => setSnackbar({ open: true, message, severity })}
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
      </Box>
    </Container>
  )
}

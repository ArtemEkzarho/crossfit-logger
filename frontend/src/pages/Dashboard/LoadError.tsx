import { Alert, Button } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useTranslation } from 'react-i18next'
import { useExerciseAnalytics } from '../../api/hooks/useExercises'
import { selectedExerciseAtom } from './atoms'

/** Shown above the data loaded earlier, if there is any */
export default function LoadError() {
  const { t } = useTranslation()
  const { data, error, isFetching, isPaused, refetch } = useExerciseAnalytics(
    useAtomValue(selectedExerciseAtom)
  )

  // The request waits for the network and goes out by itself
  if (isPaused && !data) {
    return (
      <Alert severity="warning" sx={{ mb: 3 }}>
        {t('dashboard.offline')}
      </Alert>
    )
  }

  if (!error) return null

  return (
    <Alert
      severity="error"
      sx={{ mb: 3 }}
      action={
        <Button color="inherit" size="small" disabled={isFetching} onClick={() => refetch()}>
          {t('dashboard.retry')}
        </Button>
      }
    >
      {t('dashboard.error', { message: error.message })}
    </Alert>
  )
}

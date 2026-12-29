import { Box, Container, Typography } from '@mui/material'
import { useSetAtom } from 'jotai'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { EXERCISE_NAMES, type ExerciseName } from '../../types/exercise'
import AnalyticsChart from './AnalyticsChart'
import ChartFilters from './ChartFilters'
import { PERIOD_OPTIONS, type Period } from './ChartFilters/PeriodSelector'
import LoadError from './LoadError'
import SummaryCards from './SummaryCards'
import { metricAtom, periodAtom, selectedExerciseAtom } from './atoms'
import { CHART_METRICS, type ChartMetric } from './metrics'

const EXERCISE_NAME_SET: ReadonlySet<string> = new Set(EXERCISE_NAMES)
const PERIOD_SET: ReadonlySet<number> = new Set(PERIOD_OPTIONS)
const METRIC_SET: ReadonlySet<string> = new Set(CHART_METRICS)

export default function Dashboard() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const setSelectedExercise = useSetAtom(selectedExerciseAtom)
  const setPeriod = useSetAtom(periodAtom)
  const setMetric = useSetAtom(metricAtom)

  useEffect(() => {
    const exerciseParam = searchParams.get('exercise')
    if (exerciseParam && EXERCISE_NAME_SET.has(exerciseParam)) {
      setSelectedExercise(exerciseParam as ExerciseName)
    }

    const periodParam = Number(searchParams.get('period'))
    if (PERIOD_SET.has(periodParam)) {
      setPeriod(periodParam as Period)
    }

    const metricParam = searchParams.get('metric')
    if (metricParam && METRIC_SET.has(metricParam)) {
      setMetric(metricParam as ChartMetric)
    }
  }, [searchParams, setSelectedExercise, setPeriod, setMetric])

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          {t('dashboard.title')}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {t('dashboard.subtitle')}
        </Typography>

        <Box sx={{ mt: 3 }}>
          <ChartFilters />
          <LoadError />
          <SummaryCards />
          <AnalyticsChart />
        </Box>
      </Box>
    </Container>
  )
}

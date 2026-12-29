import { useAuth } from '@clerk/react'
import { Alert, Box, Paper, Typography } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useExerciseAnalytics } from '../../api/hooks/useExercises'
import { getExerciseMetric } from '../../types/exercise'
import { metricAtom, periodAtom, selectedExerciseAtom } from './atoms'
import { buildSummary, buildVolumeSummary, type Summary, type VolumeSummary } from './buildSummary'
import { addDays, getScore, getToday } from './metrics'
import { useFormatters } from './useFormatters'

const SCORE_LABELS = { e1rm: 'e1rm', weight: 'maxWeight', reps: 'maxReps' } as const

interface Card {
  label: string
  value: string | number
  hint?: string
}

export default function SummaryCards() {
  const { t } = useTranslation()
  const { userId } = useAuth()
  const selectedExercise = useAtomValue(selectedExerciseAtom)
  const metric = useAtomValue(metricAtom)
  const period = useAtomValue(periodAtom)
  const { data: exercises } = useExerciseAnalytics(selectedExercise)
  const { formatChange, formatDate, formatEntry, formatPercent, formatShortDate, formatValue } =
    useFormatters()

  const unit = getExerciseMetric(selectedExercise)
  const score = getScore(metric, selectedExercise)
  const today = getToday()

  const own = exercises?.find((e) => e.userId === userId)
  const isVolume = metric === 'volume'
  const summary = useMemo(
    () => (own && !isVolume ? buildSummary(own, score, period, today) : null),
    [own, isVolume, score, period, today]
  )
  const volumeSummary = useMemo(
    () => (own && isVolume ? buildVolumeSummary(own, period, today) : null),
    [own, isVolume, period, today]
  )

  if (!exercises) return null

  if (!own?.weightHistory.length) {
    return (
      <Alert severity="info" sx={{ mb: 3 }}>
        {t('dashboard.summary.neverLogged')}
      </Alert>
    )
  }

  const getTrainingDaysCard = (trainingDays: number): Card => ({
    label: t('dashboard.summary.sessions'),
    value: trainingDays,
    hint: t('dashboard.summary.sessionsHint'),
  })

  const getScoreCards = ({ record, change, trainingDays, daysSinceRecord }: Summary): Card[] => {
    const recordEntry = record.point.entry
    return [
      {
        label: t('dashboard.summary.pr'),
        value: formatValue(record.point.value, unit),
        hint: [
          recordEntry && score === 'e1rm' && formatEntry(recordEntry, unit),
          record.point.isRough && t('dashboard.tooltip.rough'),
          formatDate(record.day),
        ]
          .filter(Boolean)
          .join(' · '),
      },
      {
        label: t('dashboard.summary.change'),
        value: change ? formatChange(change.value, unit) : '—',
        hint: change
          ? `${formatPercent(change.percent)} · ${formatShortDate(change.from)} → ${formatShortDate(change.to)}`
          : t('dashboard.summary.changeEmpty'),
      },
      getTrainingDaysCard(trainingDays),
      { label: t('dashboard.summary.daysSincePr'), value: daysSinceRecord },
    ]
  }

  const getVolumeCards = ({ thisWeek, average, biggest, trainingDays }: VolumeSummary): Card[] => [
    {
      label: t('dashboard.summary.thisWeek'),
      value: formatValue(thisWeek, unit),
      hint: t('dashboard.summary.thisWeekHint'),
    },
    {
      label: t('dashboard.summary.averageWeek'),
      value: average == null ? '—' : formatValue(average, unit),
      hint: t(`dashboard.summary.${average == null ? 'averageWeekEmpty' : 'averageWeekHint'}`),
    },
    {
      label: t('dashboard.summary.biggestWeek'),
      value: biggest ? formatValue(biggest.value, unit) : '—',
      hint: biggest
        ? `${formatShortDate(biggest.week)} – ${formatDate(addDays(biggest.week, 6))}`
        : undefined,
    },
    getTrainingDaysCard(trainingDays),
  ]

  const cards = summary
    ? getScoreCards(summary)
    : volumeSummary
      ? getVolumeCards(volumeSummary)
      : null
  if (!cards) return null

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
        {t('dashboard.summary.title')} ·{' '}
        {t(`dashboard.metric.${isVolume ? 'volume' : SCORE_LABELS[score]}`)}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
        }}
      >
        {cards.map(({ label, value, hint }) => (
          <Paper key={label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
              {value}
            </Typography>
            {hint && (
              <Typography variant="caption" color="text.secondary">
                {hint}
              </Typography>
            )}
          </Paper>
        ))}
      </Box>
    </Box>
  )
}

import { useAuth } from '@clerk/react'
import { Box, Paper, Typography } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useExerciseAnalytics } from '../../api/hooks/useExercises'
import { getExerciseMetric } from '../../types/exercise'
import { metricAtom, periodAtom, selectedExerciseAtom } from './atoms'
import { buildSummary } from './buildSummary'
import { getScore, getToday } from './metrics'
import { useFormatters } from './useFormatters'

const SCORE_LABELS = { e1rm: 'e1rm', weight: 'maxWeight', reps: 'maxReps' } as const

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

  const summary = useMemo(() => {
    const own = exercises?.find((e) => e.userId === userId)
    return own ? buildSummary(own, score, period, today) : null
  }, [exercises, userId, score, period, today])

  if (!summary) return null

  const { record, change } = summary
  const recordEntry = record.point.entry

  const cards = [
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
    {
      label: t('dashboard.summary.sessions'),
      value: summary.trainingDays,
      hint: t('dashboard.summary.sessionsHint'),
    },
    {
      label: t('dashboard.summary.daysSincePr'),
      value: summary.daysSinceRecord,
    },
  ]

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
        {t('dashboard.summary.title')} · {t(`dashboard.metric.${SCORE_LABELS[score]}`)}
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

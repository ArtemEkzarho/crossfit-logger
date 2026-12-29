import { ArrowBack, BarChart, Delete, Percent } from '@mui/icons-material'
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExerciseMetric } from '../../../types/exercise'
import { PERCENTAGES } from '../percentages'
import { getWorkingWeights, type OneRepMax } from '../records'

interface ExerciseDetailHeaderProps {
  name: string
  maxValue: number | undefined
  maxAddedWeight?: number
  /** For barbell exercises: working weights are percentages of it */
  oneRepMax?: OneRepMax | null
  metric: ExerciseMetric
  onBack: () => void
  onLogWeight: () => void
  onDelete: () => void
  onViewDashboard: () => void
}

export default function ExerciseDetailHeader({
  name,
  maxValue,
  maxAddedWeight,
  oneRepMax,
  metric,
  onBack,
  onLogWeight,
  onDelete,
  onViewDashboard,
}: ExerciseDetailHeaderProps) {
  const [open, setOpen] = useState(false)
  const { t, i18n } = useTranslation()
  const format = (value: number | undefined) => value?.toLocaleString(i18n.language)
  const isReps = metric === 'reps'
  const unit =
    metric === 'reps' ? t('exerciseDetail.weightHistory.header.reps') : t('dashboard.unit.kg')

  const percentLabel = t(
    isReps ? 'exerciseDetail.header.percentOfPR' : 'exerciseDetail.weights.title'
  )
  const hasPercentages = isReps ? maxValue != null : oneRepMax != null
  // Every option is a line: percent, value and what to expect
  const lines = isReps
    ? PERCENTAGES.map((percent) => ({
        percent,
        value: Math.max(1, Math.round(((maxValue ?? 0) * percent) / 100)),
        hint: null,
      }))
    : oneRepMax
      ? getWorkingWeights(oneRepMax).map(({ percent, weight, reps }) => ({
          percent,
          value: weight,
          hint:
            reps === null
              ? t('exerciseDetail.weights.manyReps')
              : t('exerciseDetail.weights.upTo', { count: reps }),
        }))
      : []

  return (
    <>
      <Button startIcon={<ArrowBack />} onClick={onBack} sx={{ mb: 2 }}>
        {t('exerciseDetail.header.back')}
      </Button>

      <Stack
        direction="row"
        spacing={2}
        useFlexGap
        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', mb: 4 }}
      >
        <Box>
          <Typography variant="h3" component="h1">
            {name}
          </Typography>
          {maxValue != null && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mt: 1 }}>
              <Typography variant="h2" color="primary" sx={{ fontWeight: 700 }}>
                {format(maxValue)}
              </Typography>
              <Typography variant="h5" color="text.secondary">
                {unit}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                {t('exerciseDetail.header.personalBest')}
              </Typography>
            </Stack>
          )}
          {maxAddedWeight != null && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t('exerciseDetail.header.maxAddedWeight', { value: format(maxAddedWeight) })}
            </Typography>
          )}
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title={!hasPercentages ? t('exerciseDetail.header.noPR') : percentLabel}>
            <span>
              <IconButton
                aria-label={percentLabel}
                onClick={() => setOpen(true)}
                disabled={!hasPercentages}
                color="primary"
                sx={{ border: 1, borderColor: 'divider' }}
              >
                <Percent />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={t('exerciseDetail.header.viewInDashboard')}>
            <IconButton
              aria-label={t('exerciseDetail.header.viewInDashboard')}
              onClick={onViewDashboard}
              color="primary"
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <BarChart />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('common.delete')}>
            <IconButton
              aria-label={t('common.delete')}
              onClick={onDelete}
              color="error"
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <Delete />
            </IconButton>
          </Tooltip>
          <Button variant="contained" onClick={onLogWeight}>
            {t('exerciseDetail.header.logEntry')}
          </Button>
        </Stack>
      </Stack>

      <Dialog open={open} onClose={() => setOpen(false)} fullScreen>
        <DialogTitle>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            {isReps
              ? t('exerciseDetail.header.prDialogTitle', { value: format(maxValue), unit })
              : t('exerciseDetail.weights.title')}
            <IconButton aria-label={t('common.close')} onClick={() => setOpen(false)}>
              <ArrowBack />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          {oneRepMax && (
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              {[
                t(`exerciseDetail.weights.${oneRepMax.isRecent ? 'recent' : 'allTime'}`, {
                  value: oneRepMax.value.toLocaleString(i18n.language, {
                    maximumFractionDigits: 1,
                  }),
                }),
                oneRepMax.isRough && t('exerciseDetail.weights.rough'),
              ]
                .filter(Boolean)
                .join(' ')}
            </Typography>
          )}
          <List disablePadding>
            {lines.map(({ percent, value, hint }) => (
              <ListItem key={percent} divider sx={{ py: 1.5, gap: 2 }}>
                <Typography variant="h6" color="text.secondary" sx={{ minWidth: 56 }}>
                  {percent}%
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, flex: 1 }}>
                  {format(value)} {unit}
                </Typography>
                {hint && <Typography color="text.secondary">{hint}</Typography>}
              </ListItem>
            ))}
          </List>
        </DialogContent>
      </Dialog>
    </>
  )
}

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
import { roundToPlates } from '../entryForm'
import { PERCENTAGES } from '../percentages'

interface ExerciseDetailHeaderProps {
  name: string
  maxValue: number | undefined
  maxAddedWeight?: number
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
  metric,
  onBack,
  onLogWeight,
  onDelete,
  onViewDashboard,
}: ExerciseDetailHeaderProps) {
  const [open, setOpen] = useState(false)
  const { t, i18n } = useTranslation()
  const format = (value: number | undefined) => value?.toLocaleString(i18n.language)
  const unit =
    metric === 'reps' ? t('exerciseDetail.weightHistory.header.reps') : t('dashboard.unit.kg')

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
          <Tooltip
            title={
              maxValue == null
                ? t('exerciseDetail.header.noPR')
                : t('exerciseDetail.header.percentOfPR')
            }
          >
            <span>
              <IconButton
                onClick={() => setOpen(true)}
                disabled={maxValue == null}
                color="primary"
                sx={{ border: 1, borderColor: 'divider' }}
              >
                <Percent />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={t('exerciseDetail.header.viewInDashboard')}>
            <IconButton
              onClick={onViewDashboard}
              color="primary"
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <BarChart />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('common.delete')}>
            <IconButton onClick={onDelete} color="error" sx={{ border: 1, borderColor: 'divider' }}>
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
            {t('exerciseDetail.header.prDialogTitle', { value: format(maxValue), unit })}
            <IconButton onClick={() => setOpen(false)}>
              <ArrowBack />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <List disablePadding>
            {PERCENTAGES.map((pct) => {
              const exact = ((maxValue ?? 0) * pct) / 100
              const value =
                metric === 'reps' ? Math.max(1, Math.round(exact)) : roundToPlates(exact)
              return (
                <ListItem key={pct} divider sx={{ py: 2 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', width: '100%' }}>
                    <Typography variant="h6" color="text.secondary">
                      {pct}%
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {format(value)} {unit}
                    </Typography>
                  </Stack>
                </ListItem>
              )
            })}
          </List>
        </DialogContent>
      </Dialog>
    </>
  )
}

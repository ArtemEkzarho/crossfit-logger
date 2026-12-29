import { Box, ButtonBase, Paper, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { WeightEntry } from '../../../types/exercise'
import { formatCalendarDate } from '../../../utils/dates'
import type { RepRecord } from '../records'

interface RepRecordsProps {
  records: RepRecord[]
  isAddedWeight: boolean
  onSelect: (entry: WeightEntry) => void
}

export default function RepRecords({ records, isAddedWeight, onSelect }: RepRecordsProps) {
  const { t, i18n } = useTranslation()

  return (
    <Box sx={{ mb: 4 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        {t(`exerciseDetail.records.${isAddedWeight ? 'addedTitle' : 'title'}`)}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
        }}
      >
        {records.map(({ reps, weight, entry }) => {
          const kg =
            weight != null && `${weight.toLocaleString(i18n.language)}${t('dashboard.unit.kg')}`
          const content = (
            <>
              <Typography variant="body2" color="text.secondary">
                {t('exerciseDetail.records.reps', { count: reps })}
              </Typography>
              <Typography
                variant="h5"
                component="p"
                color={entry ? 'text.primary' : 'text.secondary'}
                sx={{ fontWeight: entry ? 700 : 400 }}
              >
                {entry ? kg : kg ? `≈ ${kg}` : '—'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {entry
                  ? formatCalendarDate(entry.date, i18n.language)
                  : t(`exerciseDetail.records.${kg ? 'estimate' : 'none'}`)}
              </Typography>
            </>
          )
          const sx = { p: 1.5, display: 'block', textAlign: 'left', width: '100%' }

          return (
            <Paper key={reps} variant="outlined">
              {entry ? (
                <ButtonBase onClick={() => onSelect(entry)} sx={{ ...sx, borderRadius: 1 }}>
                  {content}
                </ButtonBase>
              ) : (
                <Box sx={sx}>{content}</Box>
              )}
            </Paper>
          )
        })}
      </Box>
    </Box>
  )
}

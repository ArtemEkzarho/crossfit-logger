import { Paper, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { ExerciseMetric } from '../../types/exercise'
import UserMarker from './UserMarker'
import type { ChartRow, ChartSeries } from './buildChartData'
import { addDays, type ChartMetric, type Point } from './metrics'
import { useFormatters } from './useFormatters'

interface ChartTooltipProps {
  active?: boolean
  row?: ChartRow
  series: ChartSeries[]
  metric: ChartMetric
  unit: ExerciseMetric
}

export default function ChartTooltip({ active, row, series, metric, unit }: ChartTooltipProps) {
  const { t } = useTranslation()
  const { formatDate, formatEntry, formatPercent, formatShortDate, formatValue } = useFormatters()

  const users = row ? series.filter(({ userId }) => row.points[userId]) : []
  if (!active || !row || users.length === 0) return null

  const describe = ({ value, entry, isRough }: Point) => {
    if (metric === 'volume' || !entry) return formatValue(value, unit)
    const details = formatEntry(entry, unit)
    if (metric === 'progress') return `${formatPercent(value)} (${details})`
    if (metric === 'max') return details
    const estimate = t('dashboard.tooltip.e1rm', { value: formatValue(value, unit) })
    return `${details}, ${estimate}${isRough ? ` (${t('dashboard.tooltip.rough')})` : ''}`
  }

  return (
    <Paper elevation={3} sx={{ p: 1.5 }}>
      <Typography variant="subtitle2" gutterBottom>
        {metric === 'volume'
          ? `${formatShortDate(row.day)} – ${formatDate(addDays(row.day, 6))}`
          : formatDate(row.day)}
      </Typography>
      {users.map(({ userId, name, color, marker, emphasis }) => (
        <Stack key={userId} direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <UserMarker marker={marker} color={color} />
          <Typography
            variant="body2"
            sx={{ fontWeight: emphasis === 'own' || emphasis === 'highlighted' ? 700 : 400 }}
          >
            {name}: {describe(row.points[userId]!)}
          </Typography>
        </Stack>
      ))}
    </Paper>
  )
}

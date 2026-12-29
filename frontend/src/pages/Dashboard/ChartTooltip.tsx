import { Box, Paper, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { usePlotArea } from 'recharts'
import type { ExerciseMetric } from '../../types/exercise'
import UserMarker from './UserMarker'
import type { ChartRow, ChartSeries } from './buildChartData'
import { addDays, type ChartMetric, type Point } from './metrics'
import { useFormatters } from './useFormatters'

/** On phones it leaves a part of the chart visible */
const PHONE_WIDTH = 200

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

  // A wider tooltip would stick out of the chart and make the page scroll sideways
  const plotWidth = usePlotArea()?.width ?? PHONE_WIDTH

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
    <Paper
      elevation={3}
      sx={{
        p: { xs: 1, sm: 1.5 },
        maxWidth: { xs: Math.min(PHONE_WIDTH, plotWidth), sm: plotWidth },
        overflowWrap: 'anywhere',
        whiteSpace: 'normal',
      }}
    >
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
            {name}:{' '}
            <Box
              component="span"
              sx={{ display: { xs: metric === 'volume' ? 'inline' : 'block', sm: 'inline' } }}
            >
              {describe(row.points[userId]!)}
            </Box>
          </Typography>
        </Stack>
      ))}
    </Paper>
  )
}

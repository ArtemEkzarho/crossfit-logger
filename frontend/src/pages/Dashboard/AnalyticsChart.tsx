import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useExerciseAnalytics } from '../../api/hooks/useExercises'
import { getExerciseMetric, type ExerciseMetric } from '../../types/exercise'
import { metricAtom, periodAtom, selectedExerciseAtom } from './atoms'
import { buildChartData, type ChartRow } from './buildChartData'
import ChartTooltip from './ChartTooltip'
import { getToday, type ChartMetric } from './metrics'
import { useFormatters } from './useFormatters'

interface DotProps {
  cx?: number
  cy?: number | null
  payload?: ChartRow
}

function getNoteKey(metric: ChartMetric, unit: ExerciseMetric) {
  if (metric === 'volume') return unit === 'reps' ? 'volumeReps' : 'volumeWeight'
  if (metric === 'progress') return unit === 'reps' ? 'progressReps' : 'progressE1rm'
  return metric
}

export default function AnalyticsChart() {
  const { t } = useTranslation()
  const selectedExercise = useAtomValue(selectedExerciseAtom)
  const metric = useAtomValue(metricAtom)
  const period = useAtomValue(periodAtom)
  const { data: exercises, isLoading } = useExerciseAnalytics(selectedExercise)
  const { formatDate, formatPercent, formatShortDate, formatValue } = useFormatters()

  const unit = getExerciseMetric(selectedExercise)
  const today = getToday()
  const { rows, series, records, domain, ticks } = useMemo(
    () => buildChartData(exercises ?? [], metric, period, today),
    [exercises, metric, period, today]
  )

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (series.length === 0 && records.length === 0) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
        <Typography color="text.secondary">{t('dashboard.noData')}</Typography>
      </Box>
    )
  }

  const formatTick = (value: number) =>
    metric === 'progress' ? formatPercent(value) : formatValue(value, unit)

  const tooltip = (
    <Tooltip
      content={({ active, payload }) => (
        <ChartTooltip
          active={active}
          row={payload?.[0]?.payload as ChartRow | undefined}
          series={series}
          metric={metric}
          unit={unit}
        />
      )}
    />
  )

  return (
    <>
      <ResponsiveContainer width="100%" height={400}>
        {metric === 'volume' ? (
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickFormatter={formatShortDate} />
            <YAxis width="auto" tickFormatter={formatTick} />
            {tooltip}
            <Legend />
            {series.map(({ userId, name, color }) => (
              <Bar
                key={userId}
                name={name}
                dataKey={(row: ChartRow) => row.points[userId]?.value}
                fill={color}
              />
            ))}
          </BarChart>
        ) : (
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              type="number"
              scale="time"
              domain={domain}
              ticks={ticks}
              tickFormatter={formatShortDate}
            />
            <YAxis width="auto" domain={['auto', 'auto']} tickFormatter={formatTick} />
            {tooltip}
            <Legend />
            {records.map(({ userId, color, point }) => (
              <ReferenceLine
                key={userId}
                y={point.value}
                stroke={color}
                strokeWidth={2}
                strokeDasharray="5 5"
                ifOverflow="extendDomain"
              />
            ))}
            {series.map(({ userId, name, color }) => (
              <Line
                key={userId}
                name={name}
                type="linear"
                dataKey={(row: ChartRow) => row.points[userId]?.value}
                stroke={color}
                strokeWidth={2}
                dot={({ cx, cy, payload }: DotProps) => {
                  const point = payload?.points[userId]
                  if (!point || cx == null || cy == null) return null
                  return (
                    <circle
                      key={payload.day}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill={point.isRough ? 'white' : color}
                      stroke={color}
                      strokeWidth={2}
                    />
                  )
                }}
                connectNulls
              />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
      {records.length > 0 && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {t('dashboard.records')}
          </Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2 }}>
            {records.map(({ userId, name, color, day, point }) => (
              <Typography key={userId} variant="caption">
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: 16,
                    mr: 0.5,
                    verticalAlign: 'middle',
                    borderTop: `2px dashed ${color}`,
                  }}
                />
                {name}: {formatValue(point.value, unit)}, {formatDate(day)}
              </Typography>
            ))}
          </Stack>
        </Box>
      )}
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
        {t(`dashboard.note.${getNoteKey(metric, unit)}`)}
      </Typography>
    </>
  )
}

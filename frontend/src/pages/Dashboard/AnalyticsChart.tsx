import { useAuth } from '@clerk/react'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import ChartLegend from './ChartLegend'
import ChartTooltip from './ChartTooltip'
import UserMarker, { MarkerShape } from './UserMarker'
import { highlightedUsersAtom, metricAtom, periodAtom, selectedExerciseAtom } from './atoms'
import { buildChartData, type ChartRow, type ChartSeries } from './buildChartData'
import { getToday, type ChartMetric } from './metrics'
import { useFormatters } from './useFormatters'

interface DotProps {
  cx?: number
  cy?: number | null
  payload?: ChartRow
}

const LINE_STYLES: Record<
  ChartSeries['emphasis'],
  { width: number; radius: number; opacity: number }
> = {
  own: { width: 3.5, radius: 5, opacity: 1 },
  highlighted: { width: 2.5, radius: 4, opacity: 1 },
  normal: { width: 2, radius: 4, opacity: 1 },
  muted: { width: 1.5, radius: 2.5, opacity: 0.35 },
}

/** From the back to the front, so that muted lines never cover the others */
const DRAW_ORDER: ChartSeries['emphasis'][] = ['muted', 'normal', 'highlighted', 'own']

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
  const { userId: ownUserId } = useAuth()
  const highlighted = useAtomValue(highlightedUsersAtom)
  const { data: exercises, isLoading } = useExerciseAnalytics(selectedExercise)
  const { formatDate, formatPercent, formatShortDate, formatValue } = useFormatters()

  const unit = getExerciseMetric(selectedExercise)
  const today = getToday()
  const { rows, series, ownRecord, records, domain, ticks } = useMemo(
    () => buildChartData(exercises ?? [], metric, period, today, { ownUserId, highlighted }),
    [exercises, metric, period, today, ownUserId, highlighted]
  )

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
        <CircularProgress />
      </Box>
    )
  }

  // The error is shown above
  if (!exercises) return null

  const hasChart = series.length > 0 || ownRecord != null
  const drawnSeries = DRAW_ORDER.flatMap((emphasis) =>
    series.filter((user) => user.emphasis === emphasis)
  )

  const noData = (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
      <Typography color="text.secondary">{t('dashboard.noData')}</Typography>
    </Box>
  )
  if (!hasChart && records.length === 0) return noData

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
      {!hasChart ? (
        noData
      ) : (
        <ResponsiveContainer width="100%" height={400}>
          {metric === 'volume' ? (
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tickFormatter={formatShortDate} />
              <YAxis width="auto" tickFormatter={formatTick} />
              {tooltip}
              {series.map(({ userId, name, color, emphasis }) => (
                <Bar
                  key={userId}
                  name={name}
                  dataKey={(row: ChartRow) => row.points[userId]?.value}
                  fill={color}
                  fillOpacity={LINE_STYLES[emphasis].opacity}
                  radius={[4, 4, 0, 0]}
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
              {ownRecord && (
                <ReferenceLine
                  y={ownRecord.point.value}
                  stroke={ownRecord.color}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  ifOverflow="extendDomain"
                  label={{
                    value: t('dashboard.ownRecord', {
                      value: formatValue(ownRecord.point.value, unit),
                    }),
                    position: 'insideBottomLeft',
                    fontSize: 12,
                  }}
                />
              )}
              {drawnSeries.map(({ userId, name, color, marker, emphasis }) => {
                const { width, radius, opacity } = LINE_STYLES[emphasis]
                return (
                  <Line
                    key={userId}
                    name={name}
                    type="linear"
                    dataKey={(row: ChartRow) => row.points[userId]?.value}
                    stroke={color}
                    strokeWidth={width}
                    strokeOpacity={opacity}
                    dot={({ cx, cy, payload }: DotProps) => {
                      const point = payload?.points[userId]
                      if (!point || cx == null || cy == null) return null
                      return (
                        <MarkerShape
                          key={payload.day}
                          marker={marker}
                          cx={cx}
                          cy={cy}
                          r={radius}
                          color={color}
                          isHollow={point.isRough}
                          opacity={opacity}
                        />
                      )
                    }}
                    connectNulls
                  />
                )
              })}
            </LineChart>
          )}
        </ResponsiveContainer>
      )}
      {series.length > 0 && <ChartLegend series={series} />}
      {records.length > 0 && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {t('dashboard.records')}
          </Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2 }}>
            {records.map(({ userId, name, color, marker, day, point }) => (
              <Stack key={userId} direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
                <UserMarker marker={marker} color={color} />
                <Typography variant="caption">
                  {name}: {formatValue(point.value, unit)}, {formatDate(day)}
                </Typography>
              </Stack>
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

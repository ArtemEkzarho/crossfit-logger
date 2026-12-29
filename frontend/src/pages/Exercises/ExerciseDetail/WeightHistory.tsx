import { Delete, Edit } from '@mui/icons-material'
import {
  Box,
  Card,
  Chip,
  Divider,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExerciseMetric, WeightEntry } from '../../../types/exercise'
import { getBestValue } from '../../../types/exercise'
import { formatCalendarDate } from '../../../utils/dates'
import { groupByDay } from '../history'
import { useEntryFormatter } from '../useEntryFormatter'

interface WeightHistoryProps {
  entries: WeightEntry[]
  maxValue: number | undefined
  metric: ExerciseMetric
  onEdit: (entry: WeightEntry) => void
  onDelete: (entryId: string) => void
}

function EntryActions({
  entry,
  onEdit,
  onDelete,
}: { entry: WeightEntry } & Pick<WeightHistoryProps, 'onEdit' | 'onDelete'>) {
  const { t } = useTranslation()
  return (
    <Box sx={{ whiteSpace: 'nowrap' }}>
      <Tooltip title={t('common.edit')}>
        <IconButton
          aria-label={t('common.edit')}
          onClick={(e) => {
            e.stopPropagation()
            onEdit(entry)
          }}
        >
          <Edit fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('common.delete')}>
        <IconButton
          aria-label={t('common.delete')}
          color="error"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(entry._id)
          }}
        >
          <Delete fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  )
}

export default function WeightHistory({
  entries,
  maxValue,
  metric,
  onEdit,
  onDelete,
}: WeightHistoryProps) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const isReps = metric === 'reps'
  const { t, i18n } = useTranslation()
  const formatEntry = useEntryFormatter()
  const days = groupByDay(entries)
  const isRecord = (entry: WeightEntry) =>
    maxValue !== undefined && getBestValue([entry], metric) === maxValue

  if (entries.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">{t('exerciseDetail.weightHistory.empty')}</Typography>
      </Paper>
    )
  }

  const recordChip = (
    <Chip label={t('exerciseDetail.weightHistory.pr')} size="small" color="primary" />
  )

  if (isMobile) {
    return (
      <Stack spacing={2}>
        {days.map(({ day, entries }) => (
          <Card key={day}>
            <Typography variant="body2" color="text.secondary" sx={{ px: 2, pt: 1.5 }}>
              {formatCalendarDate(day, i18n.language)}
            </Typography>
            {entries.map((entry, i) => (
              <Fragment key={entry._id}>
                {i > 0 && <Divider sx={{ mx: 2 }} />}
                <Stack
                  direction="row"
                  onClick={() => onEdit(entry)}
                  sx={{ alignItems: 'center', pl: 2, pr: 1, py: 0.5, cursor: 'pointer' }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Typography sx={{ fontWeight: 700 }}>{formatEntry(entry, metric)}</Typography>
                      {isRecord(entry) && recordChip}
                    </Stack>
                    {entry.notes && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: 'anywhere' }}
                      >
                        {entry.notes}
                      </Typography>
                    )}
                  </Box>
                  <EntryActions entry={entry} onEdit={onEdit} onDelete={onDelete} />
                </Stack>
              </Fragment>
            ))}
          </Card>
        ))}
      </Stack>
    )
  }

  const hasAddedWeight = isReps && entries.some(({ weight }) => weight != null)
  const header = (key: string) => t(`exerciseDetail.weightHistory.header.${key}`)

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>{header('date')}</TableCell>
            {!isReps && <TableCell align="right">{header('weight')}</TableCell>}
            <TableCell align="right">{header('reps')}</TableCell>
            {hasAddedWeight && <TableCell align="right">{header('addedWeight')}</TableCell>}
            <TableCell align="right">{header('sets')}</TableCell>
            <TableCell>{header('notes')}</TableCell>
            <TableCell align="center">{header('actions')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {days.map(({ day, entries }) =>
            entries.map((entry, i) => {
              const best = (
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center', justifyContent: 'flex-end' }}
                >
                  {isRecord(entry) && recordChip}
                  <Typography sx={{ fontWeight: isRecord(entry) ? 700 : 400 }}>
                    {(isReps ? entry.reps : entry.weight)?.toLocaleString(i18n.language) ?? '—'}
                  </Typography>
                </Stack>
              )
              // A line only under the last set of the day keeps the day together
              const isLast = i === entries.length - 1
              return (
                <TableRow
                  key={entry._id}
                  hover
                  onClick={() => onEdit(entry)}
                  sx={{ cursor: 'pointer', '& > td': { border: isLast ? undefined : 0 } }}
                >
                  <TableCell>{i === 0 && formatCalendarDate(day, i18n.language)}</TableCell>
                  <TableCell align="right">{best}</TableCell>
                  {!isReps && <TableCell align="right">{entry.reps ?? '—'}</TableCell>}
                  {hasAddedWeight && (
                    <TableCell align="right">
                      {entry.weight?.toLocaleString(i18n.language) ?? '—'}
                    </TableCell>
                  )}
                  <TableCell align="right">{entry.sets ?? '—'}</TableCell>
                  <TableCell sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {entry.notes || '—'}
                  </TableCell>
                  <TableCell align="center">
                    <EntryActions entry={entry} onEdit={onEdit} onDelete={onDelete} />
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

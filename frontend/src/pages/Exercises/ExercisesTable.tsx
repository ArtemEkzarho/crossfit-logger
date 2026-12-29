import { Add, ChevronRight, Delete } from '@mui/icons-material'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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
import { useTranslation } from 'react-i18next'
import type { Exercise } from '../../types/exercise'
import { getExerciseMetric, getMaxValue } from '../../types/exercise'
import { formatCalendarDate } from '../../utils/dates'

interface ExercisesTableProps {
  exercises: Exercise[]
  onNavigate: (name: string) => void
  onCreate: () => void
  onDelete: (exercise: Exercise) => void
}

export default function ExercisesTable({
  exercises,
  onNavigate,
  onCreate,
  onDelete,
}: ExercisesTableProps) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const { t, i18n } = useTranslation()

  if (exercises.length === 0) {
    return (
      <Paper sx={{ p: 4, mt: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          {t('exercises.table.empty')}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {t('exercises.table.emptyDesc')}
        </Typography>
        <Button variant="contained" startIcon={<Add />} onClick={onCreate}>
          {t('exercises.table.logEntry')}
        </Button>
      </Paper>
    )
  }

  if (isMobile) {
    return (
      <Stack spacing={2} sx={{ mt: 3 }}>
        {exercises.map((exercise) => {
          const maxValue = getMaxValue(exercise)
          const metric = getExerciseMetric(exercise.name)
          const lastEntry = exercise.weightHistory?.[exercise.weightHistory.length - 1]
          return (
            <Card
              key={exercise._id}
              onClick={() => onNavigate(exercise.name)}
              sx={{ cursor: 'pointer' }}
            >
              <CardContent>
                <Stack
                  direction="row"
                  sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Box>
                    <Typography variant="h6">{exercise.name}</Typography>
                    <Stack
                      direction="row"
                      spacing={1}
                      useFlexGap
                      sx={{ flexWrap: 'wrap', mt: 0.5 }}
                    >
                      {maxValue != null && (
                        <Chip
                          label={`${maxValue} ${metric === 'reps' ? t('exerciseDetail.weightHistory.header.reps') : t('dashboard.unit.kg')}`}
                          size="small"
                          color="primary"
                        />
                      )}
                      {lastEntry && (
                        <Chip
                          label={formatCalendarDate(lastEntry.date, i18n.language)}
                          size="small"
                          variant="outlined"
                        />
                      )}
                      <Chip
                        label={`${exercise.weightHistory.length} ${t('exercises.table.header.entries').toLowerCase()}`}
                        size="small"
                        variant="outlined"
                      />
                    </Stack>
                  </Box>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Tooltip title={t('common.delete')}>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDelete(exercise)
                        }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <ChevronRight color="action" />
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          )
        })}
      </Stack>
    )
  }

  return (
    <TableContainer component={Paper} sx={{ mt: 3 }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>{t('exercises.table.header.exercise')}</TableCell>
            <TableCell align="right">{t('exercises.table.header.best')}</TableCell>
            <TableCell align="right">{t('exercises.table.header.entries')}</TableCell>
            <TableCell>{t('exercises.table.header.lastLogged')}</TableCell>
            <TableCell align="center">{t('exercises.table.header.actions')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {exercises.map((exercise) => {
            const maxValue = getMaxValue(exercise)
            const metric = getExerciseMetric(exercise.name)
            const lastEntry = exercise.weightHistory?.[exercise.weightHistory.length - 1]
            return (
              <TableRow
                key={exercise._id}
                hover
                onClick={() => onNavigate(exercise.name)}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell component="th" scope="row">
                  <Typography sx={{ fontWeight: 500 }}>{exercise.name}</Typography>
                </TableCell>
                <TableCell align="right">
                  {maxValue != null ? (
                    <Typography color="primary" sx={{ fontWeight: 700 }}>
                      {maxValue}{' '}
                      {metric === 'reps'
                        ? t('exerciseDetail.weightHistory.header.reps')
                        : t('dashboard.unit.kg')}
                    </Typography>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell align="right">{exercise.weightHistory.length}</TableCell>
                <TableCell>
                  {lastEntry ? formatCalendarDate(lastEntry.date, i18n.language) : '—'}
                </TableCell>
                <TableCell align="center">
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Tooltip title={t('common.delete')}>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDelete(exercise)
                        }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <ChevronRight color="action" />
                  </Stack>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

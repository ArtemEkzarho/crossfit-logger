import { ButtonBase, Stack, Typography } from '@mui/material'
import { useSetAtom } from 'jotai'
import { useTranslation } from 'react-i18next'
import UserMarker from './UserMarker'
import { toggleHighlightedUserAtom } from './atoms'
import type { ChartSeries } from './buildChartData'

export default function ChartLegend({ series }: { series: ChartSeries[] }) {
  const { t } = useTranslation()
  const toggleHighlighted = useSetAtom(toggleHighlightedUserAtom)
  const canHighlight = series.some(({ emphasis }) => emphasis !== 'own')

  return (
    <>
      <Stack
        direction="row"
        useFlexGap
        sx={{ flexWrap: 'wrap', justifyContent: 'center', gap: 0.5, mt: 1 }}
      >
        {series.map(({ userId, name, color, marker, emphasis }) => {
          const isOwn = emphasis === 'own'
          const isHighlighted = emphasis === 'highlighted'
          const label = (
            <>
              <UserMarker marker={marker} color={color} />
              <Typography
                component="span"
                variant="body2"
                color={emphasis === 'muted' ? 'text.secondary' : 'text.primary'}
                sx={{ fontWeight: isOwn || isHighlighted ? 700 : 400 }}
              >
                {isOwn ? t('dashboard.legend.own', { name }) : name}
              </Typography>
            </>
          )
          const sx = {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            minHeight: 32,
            px: 1,
            borderRadius: 1,
          }

          return isOwn ? (
            <Stack key={userId} direction="row" sx={sx}>
              {label}
            </Stack>
          ) : (
            <ButtonBase
              key={userId}
              aria-pressed={isHighlighted}
              onClick={() => toggleHighlighted(userId)}
              sx={{
                ...sx,
                bgcolor: isHighlighted ? 'action.selected' : undefined,
                '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
              }}
            >
              {label}
            </ButtonBase>
          )
        })}
      </Stack>
      {canHighlight && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', textAlign: 'center' }}
        >
          {t('dashboard.legend.hint')}
        </Typography>
      )}
    </>
  )
}

import { createTheme } from '@mui/material'

/**
 * A closing dialog is already hidden from screen readers, so focus must not stay in it or come back
 * to it. MUI returns focus to the opener, but there may be none: a clicked table row can't have
 * focus, and a saved entry may replace the button that opened it.
 */
const lockDialog = (dialog: HTMLElement) => {
  const focused = document.activeElement
  if (focused instanceof HTMLElement && dialog.contains(focused)) focused.blur()
  dialog.inert = true
}

// The same dialog can open again before it has faded out
const unlockDialog = (dialog: HTMLElement) => {
  dialog.inert = false
}

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  components: {
    // On closing, focus returns to the page at once. By default the page stays hidden from screen
    // readers until the end of the animation, and browsers warn about focus in a hidden element.
    MuiDialog: {
      defaultProps: {
        closeAfterTransition: false,
        slotProps: { transition: { onEnter: unlockDialog, onExit: lockDialog } },
      },
    },
    MuiDrawer: { defaultProps: { closeAfterTransition: false } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          fontSize: '0.875rem',
          padding: '8px 12px',
        },
      },
    },
  },
})

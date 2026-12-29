import { createTheme } from '@mui/material'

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
    MuiDialog: { defaultProps: { closeAfterTransition: false } },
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

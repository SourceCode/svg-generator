/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { createTheme } from '@mui/material';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#FF0000', 
    },
    secondary: {
      main: '#ffffff',
    },
    background: {
      default: '#09090b', // Zinc 950
      paper: '#18181b',   // Zinc 900
    },
    text: {
      primary: '#e4e4e7', // Zinc 200
      secondary: '#a1a1aa', // Zinc 400
    },
    divider: '#27272a', // Zinc 800
  },
  typography: {
    fontFamily: '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
    fontSize: 12,
    h6: {
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      fontSize: '0.75rem',
      fontWeight: 700,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    }
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          fontSize: '0.7rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }
      }
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#000000',
          borderBottom: '1px solid #27272a',
          boxShadow: 'none',
        }
      }
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#09090b',
          borderRight: '1px solid #27272a',
          borderLeft: '1px solid #27272a',
        }
      }
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          backgroundColor: 'transparent',
          boxShadow: 'none',
          '&:before': { display: 'none' },
          borderBottom: '1px solid #27272a',
        }
      }
    },
    MuiSlider: {
      styleOverrides: {
        root: {
          color: '#ef4444',
        },
        thumb: {
          width: 12,
          height: 12,
          '&:hover': {
            boxShadow: '0 0 0 8px rgba(239, 68, 68, 0.16)',
          },
        }
      }
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          paddingTop: 6,
          paddingBottom: 6,
          fontSize: '0.75rem',
        }
      }
    },
    MuiInputBase: {
        styleOverrides: {
            root: {
                fontSize: '0.75rem',
            }
        }
    }
  }
});
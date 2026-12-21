import { createTheme, type Theme } from "@mui/material/styles";
import type {} from "@mui/x-data-grid/themeAugmentation";
import { tokens, type ThemeMode } from "./tokens";

const buildTheme = (mode: ThemeMode) => {
  const color = tokens[mode];
  return createTheme({
    palette: {
      mode,
      primary: { main: color.brand, contrastText: color["on-brand"] },
      error: { main: color.danger },
      warning: { main: color.warn },
      background: { default: color.canvas, paper: color.surface },
      text: { primary: color.ink, secondary: color.muted },
      divider: color.line,
    },
    shape: { borderRadius: 9 },
    typography: { fontFamily: "var(--font-sans), system-ui, sans-serif" },
    components: {
      MuiDataGrid: {
        defaultProps: { rowHeight: 46, columnHeaderHeight: 42 },
        styleOverrides: {
          root: {
            "--DataGrid-containerBackground": color.sunken,
            "--DataGrid-rowBorderColor": color.line,
            backgroundColor: color.surface,
            borderColor: color.line,
            borderRadius: 12,
            color: color.ink,
            fontSize: 13,
            fontVariantNumeric: "tabular-nums",
          },
          columnHeaderTitle: {
            color: color.muted,
            fontSize: 12,
            fontWeight: 600,
          },
        },
      },
    },
  });
};

export const muiThemes: Record<ThemeMode, Theme> = {
  light: buildTheme("light"),
  dark: buildTheme("dark"),
};

"use client";
import { createTheme } from "@mui/material/styles";
export const tokens = {
  colors: {
    canvas: "#101819",
    surface: "#192727",
    gold: "#e5c996",
    text: "#f2f4ed",
    muted: "#c2cec6",
    line: "rgba(231, 235, 220, .16)",
  },
  radius: { small: 12, card: 24, pill: 999 },
  glass: {
    surface: "rgba(37, 54, 51, .82)",
    border: "1px solid rgba(231,235,220,.17)",
    shadow: "0 18px 50px rgba(0,0,0,.24)",
  },
};
export const theme = createTheme({
  direction: "rtl",
  palette: {
    mode: "dark",
    primary: { main: tokens.colors.gold, contrastText: "#18211d" },
    background: { default: tokens.colors.canvas, paper: tokens.colors.surface },
    text: { primary: tokens.colors.text, secondary: tokens.colors.muted },
  },
  typography: {
    fontFamily: "Vazirmatn, Tahoma, sans-serif",
    body1: { lineHeight: 1.9 },
    button: { fontWeight: 700, textTransform: "none" },
  },
  shape: { borderRadius: tokens.radius.small },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.pill,
          minHeight: 46,
          paddingInline: 22,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: tokens.radius.card, backgroundImage: "none" },
      },
    },
    MuiTextField: {
      defaultProps: { variant: "outlined", fullWidth: true, size: "small" },
    },
    MuiFormControl: { defaultProps: { size: "small" } },
    MuiDialog: {
      defaultProps: { dir: "rtl" },
      styleOverrides: {
        paper: { borderRadius: tokens.radius.card, backgroundImage: "none" },
      },
    },
    MuiDrawer: { defaultProps: { dir: "rtl" } },
    MuiMenu: { defaultProps: { dir: "rtl" } },
  },
});

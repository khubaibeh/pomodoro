import * as stylex from "@stylexjs/stylex";

const dark = "@media (prefers-color-scheme: dark)";

export const colors = stylex.defineVars({
  bg: { default: "#f7f5f2", [dark]: "#171513" },
  surface: { default: "#ffffff", [dark]: "#211e1b" },
  text: { default: "#1c1a17", [dark]: "#f2efea" },
  muted: { default: "#6f6a63", [dark]: "#a39d94" },
  accent: { default: "#d9480f", [dark]: "#ff7a45" },
  border: { default: "#e4e0da", [dark]: "#34302b" },
});

export const fonts = stylex.defineVars({
  sans: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif',
  mono: '"Cascadia Code", Consolas, ui-monospace, monospace',
});

export const space = stylex.defineVars({
  s2: "0.5rem",
  s4: "1rem",
  s8: "2rem",
});

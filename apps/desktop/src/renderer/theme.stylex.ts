import * as stylex from "@stylexjs/stylex";

export const fonts = stylex.defineConsts({
  sans: '"Inter Variable", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
});

export const text = stylex.defineConsts({
  xs2: "11px",
  xs: "12px",
  sm: "13px",
  md: "14px",
  lg: "16px",
  xl: "20px",
  xl2: "24px",
  xl3: "32px",
  xl4: "44px",
});

export const leading = stylex.defineConsts({
  tight: "1.2",
  snug: "1.35",
  base: "1.5",
});

export const weight = stylex.defineConsts({
  regular: "430",
  medium: "520",
  semibold: "600",
  bold: "680",
});

export const tracking = stylex.defineConsts({
  tight: "-0.024em",
  base: "-0.011em",
  wide: "0.07em",
});

export const space = stylex.defineConsts({
  s1: "4px",
  s2: "8px",
  s3: "12px",
  s4: "16px",
  s5: "20px",
  s6: "24px",
  s8: "32px",
  s10: "40px",
  s12: "48px",
  s16: "64px",
});

export const radius = stylex.defineConsts({
  xs: "4px",
  sm: "6px",
  md: "8px",
  lg: "12px",
  xl: "16px",
  xl2: "24px",
  full: "999px",
});

export const control = stylex.defineConsts({
  sm: "28px",
  md: "36px",
  lg: "44px",
  xl: "52px",
});

export const controlPad = stylex.defineConsts({
  sm: "10px",
  md: "14px",
  lg: "20px",
  xl: "28px",
});

export const icon = stylex.defineConsts({
  sm: "16px",
  md: "18px",
  lg: "22px",
});

export const motion = stylex.defineConsts({
  fast: "120ms",
  base: "200ms",
  slow: "360ms",
  easeOut: "cubic-bezier(.2,.8,.2,1)",
  easeSpring: "cubic-bezier(.3,1.5,.5,1)",
});

export const colors = stylex.defineVars({
  bg: "#f7f6f3",
  surface: "#ffffff",
  surfaceRaised: "#ffffff",
  surfaceSunken: "#f4f3ef",
  surfaceHover: "#eeece8",
  surfacePressed: "#e6e4de",
  line: "#ebe9e4",
  lineStrong: "#dad7d0",
  text: "#22201d",
  text2: "#67645d",
  text3: "#9a968e",
  ink: "#22201d",
  onInk: "#ffffff",
  inkHover: "color-mix(in srgb, #22201d 84%, #ffffff)",
  accent: "#e0603f",
  accentHover: "color-mix(in srgb, #e0603f 88%, #000)",
  accentText: "#b4432a",
  accentFill: "#f4977b",
  accentTrack: "#f7e8e2",
  accentSoft: "#fcede7",
  onAccent: "#ffffff",
  rest: "#3a9b7a",
  restText: "#1e7155",
  restFill: "#85ceb1",
  restTrack: "#e3f1eb",
  restSoft: "#e7f4ee",
  star: "#f2a62e",
  starEmpty: "#e0ddd6",
  success: "#2e8a5e",
  successSoft: "#e5f3ec",
  warning: "#9c6210",
  warningSoft: "#fbf0db",
  danger: "#c23b3b",
  dangerSoft: "#fbe9e7",
  dangerRing: "color-mix(in srgb, #c23b3b 16%, transparent)",
  info: "#3768a8",
  infoSoft: "#e8eff8",
  tagPodcast: "#7d68d4",
  tagStudio: "#2f8bb5",
  tagPersonal: "#c4782b",
  tagOther: "#8a867e",
  focus: "color-mix(in srgb, #e0603f 30%, transparent)",
  hairline: "color-mix(in srgb, #22201d 5%, transparent)",
  inputHover: "color-mix(in srgb, #dad7d0 50%, #9a968e)",
  scrim: "#1b19164d",
  roomWall: "#fbefe6",
  roomFloor: "#efdcc9",
});

export const shadows = stylex.defineVars({
  s1: "0 1px 2px #1d1a160f, 0 0 0 1px #1d1a1609",
  s2: "0 8px 24px #1d1a1614, 0 1px 3px #1d1a160f, 0 0 0 1px #1d1a1608",
  s3: "0 24px 64px #1d1a162b, 0 4px 12px #1d1a1612, 0 0 0 1px #1d1a160a",
});

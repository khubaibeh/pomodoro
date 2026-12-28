import * as stylex from "@stylexjs/stylex";
import { colors, fonts, leading, shadows, text, tracking, weight } from "./theme.stylex.ts";

export const attrs = stylex.attrs;

export const darkColors = stylex.createTheme(colors, {
  bg: "#131211",
  surface: "#1b1a18",
  surfaceRaised: "#242320",
  surfaceSunken: "#161514",
  surfaceHover: "#272522",
  surfacePressed: "#302e2a",
  line: "#2b2926",
  lineStrong: "#3b3934",
  text: "#f3f0e9",
  text2: "#aba69c",
  text3: "#78746c",
  ink: "#f3f0e9",
  onInk: "#1a1917",
  inkHover: "color-mix(in srgb, #f3f0e9 84%, #1b1a18)",
  accent: "#f0805f",
  accentHover: "color-mix(in srgb, #f0805f 88%, #000)",
  accentText: "#ff9d82",
  accentFill: "#cf6a4e",
  accentTrack: "#30221d",
  accentSoft: "#35221c",
  onAccent: "#ffffff",
  rest: "#5fbf9c",
  restText: "#8fdcbd",
  restFill: "#3e9377",
  restTrack: "#1b2a24",
  restSoft: "#1a2b25",
  star: "#f6b84f",
  starEmpty: "#403d38",
  success: "#5cc495",
  successSoft: "#173026",
  warning: "#e2a84c",
  warningSoft: "#33280f",
  danger: "#f07a74",
  dangerSoft: "#3a1c1a",
  dangerRing: "color-mix(in srgb, #f07a74 16%, transparent)",
  info: "#80afe8",
  infoSoft: "#1a2738",
  tagPodcast: "#a898f0",
  tagStudio: "#6cbbe0",
  tagPersonal: "#e5a663",
  tagOther: "#a29d94",
  focus: "color-mix(in srgb, #f0805f 30%, transparent)",
  hairline: "color-mix(in srgb, #f3f0e9 5%, transparent)",
  inputHover: "color-mix(in srgb, #3b3934 50%, #78746c)",
  scrim: "#000000a0",
  roomWall: "#2a221d",
  roomFloor: "#3a2d24",
});

export const darkShadows = stylex.createTheme(shadows, {
  s1: "0 1px 2px #0007, 0 0 0 1px #ffffff0b",
  s2: "0 10px 28px #0009, 0 0 0 1px #ffffff0e",
  s3: "0 24px 64px #000b, 0 0 0 1px #ffffff12",
});

export const styles = stylex.create({
  root: {
    minHeight: "100dvh",
    colorScheme: "light",
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.sans,
    fontSize: text.md,
    fontWeight: weight.regular,
    lineHeight: leading.base,
    letterSpacing: tracking.base,
    fontFeatureSettings: '"cv11"',
    fontVariantNumeric: "tabular-nums",
    WebkitFontSmoothing: "antialiased",
    textRendering: "optimizeLegibility",
  },
  dark: {
    colorScheme: "dark",
  },
  floating: {
    backgroundColor: colors.surfaceSunken,
  },
});

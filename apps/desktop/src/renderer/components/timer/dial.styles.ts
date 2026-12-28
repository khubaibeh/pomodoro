import * as stylex from "@stylexjs/stylex";
import { colors, motion, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const dial = stylex.create({
  root: {
    position: "relative",
    width: {
      default: "clamp(160px, calc(100vh - 420px), 300px)",
      "@media (max-height: 620px)": "clamp(160px, calc(100vh - 370px), 260px)",
    },
    aspectRatio: "1",
    display: "grid",
    placeItems: "center",
    flex: "none",
    isolation: "isolate",
    textAlign: "center",
    containerType: "inline-size",
  },
  svg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    zIndex: -1,
    overflow: "visible",
  },
  minor: {
    stroke: colors.lineStrong,
  },
  major: {
    stroke: colors.text3,
  },
  track: {
    fill: "none",
    stroke: colors.accentTrack,
    transitionProperty: "stroke, opacity",
    transitionDuration: motion.slow,
  },
  fill: {
    fill: "none",
    stroke: colors.accentFill,
    transitionProperty: "stroke, opacity",
    transitionDuration: motion.slow,
  },
  restTrack: {
    stroke: colors.restTrack,
  },
  restFill: {
    stroke: colors.restFill,
  },
  paused: {
    opacity: 0.55,
  },
  hairline: {
    fill: "none",
    stroke: colors.hairline,
  },
  time: {
    display: "block",
    fontSize: "20cqi",
    fontWeight: 500,
    letterSpacing: "-0.045em",
    lineHeight: 1,
    color: colors.text,
    fontVariantNumeric: "tabular-nums",
    transitionProperty: "color",
    transitionDuration: motion.base,
  },
  timePaused: {
    color: colors.text2,
  },
  label: {
    display: "block",
    marginTop: "3cqi",
    fontSize: text.sm,
    fontWeight: weight.medium,
    color: colors.text2,
  },
});

export const ring = stylex.create({
  root: {
    display: "block",
    flex: "none",
  },
  track: {
    fill: "none",
    stroke: `color-mix(in srgb, ${colors.accent} 18%, transparent)`,
  },
  fill: {
    fill: "none",
    stroke: colors.accent,
  },
  restTrack: {
    stroke: `color-mix(in srgb, ${colors.rest} 18%, transparent)`,
  },
  restFill: {
    stroke: colors.rest,
  },
});

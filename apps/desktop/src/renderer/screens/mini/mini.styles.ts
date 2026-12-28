import * as stylex from "@stylexjs/stylex";
import { colors, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const mini = stylex.create({
  root: {
    height: "100dvh",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    paddingBlock: 0,
    paddingLeft: "6px",
    paddingRight: "14px",
    backgroundColor: colors.surface,
    position: "relative",
    overflow: "hidden",
  },
  expand: {
    width: 28,
    height: 28,
    color: { default: colors.text3, ":hover": colors.text },
  },
  sprite: {
    marginInline: "-6px",
  },
  body: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 1,
    minWidth: 0,
  },
  overline: {
    lineHeight: "14px",
  },
  overlineFocus: {
    color: colors.accentText,
  },
  overlineRest: {
    color: colors.restText,
  },
  title: {
    fontSize: text.sm,
    fontWeight: weight.semibold,
    lineHeight: 1.25,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    overflowWrap: "anywhere",
  },
  time: {
    fontSize: "26px",
    fontWeight: weight.semibold,
    letterSpacing: "-0.04em",
    flex: "none",
    fontVariantNumeric: "tabular-nums",
  },
  timePaused: {
    color: colors.text2,
  },
  play: {
    borderRadius: "50%",
  },
  meterFill: {
    transitionProperty: "none",
  },
  meter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    borderRadius: 0,
    backgroundColor: colors.line,
  },
});

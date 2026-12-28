import * as stylex from "@stylexjs/stylex";
import {
  colors,
  controlPad,
  motion,
  radius,
  shadows,
  space,
  text,
  weight,
} from "../../../theme.stylex.ts";

export { attrs } from "../../../styles.ts";

export const segmented = stylex.create({
  root: {
    display: "inline-flex",
    padding: 3,
    gap: 2,
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  option: {
    height: 28,
    paddingInline: controlPad.md,
    borderRadius: radius.sm,
    fontSize: text.sm,
    fontWeight: weight.medium,
    color: { default: colors.text2, ":hover": colors.text },
    flex: 1,
    whiteSpace: "nowrap",
    transitionProperty: "background-color, color",
    transitionDuration: motion.fast,
  },
  on: {
    backgroundColor: colors.surfaceRaised,
    color: { default: colors.text, ":hover": colors.text },
    boxShadow: shadows.s1,
  },
});

export const report = stylex.create({
  timeline: {
    marginTop: space.s5,
  },
  empty: {
    margin: 0,
    fontSize: text.xs,
    color: colors.text2,
  },
  trail: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: space.s1,
  },
  total: {
    color: colors.text,
    fontWeight: weight.semibold,
  },
  project: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    columnGap: space.s2,
    rowGap: 6,
    alignItems: "center",
    paddingBlock: space.s3,
    borderTopWidth: { default: 1, ":first-child": 0 },
    borderTopStyle: "solid",
    borderTopColor: colors.line,
  },
  projectTotal: {
    fontSize: text.sm,
    fontWeight: weight.semibold,
  },
  projectMeter: {
    gridColumn: "1 / -1",
  },
  distRow: {
    display: "flex",
    alignItems: "center",
    gap: space.s3,
    minHeight: 40,
    fontSize: text.sm,
    color: colors.text2,
    borderTopWidth: { default: 1, ":first-child": 0 },
    borderTopStyle: "solid",
    borderTopColor: colors.line,
  },
  distLabel: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    minWidth: 44,
  },
  distStar: {
    fill: colors.star,
  },
  distMeter: {
    flex: 1,
    marginInline: space.s3,
  },
  distCount: {
    color: colors.text,
    fontWeight: weight.medium,
    textAlign: "right",
  },
});

export const chart = stylex.create({
  root: {
    display: "grid",
    gridTemplateColumns: "28px 1fr",
    gap: space.s2,
    height: 196,
    marginTop: space.s4,
  },
  axis: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    fontSize: text.xs2,
    color: colors.text3,
    textAlign: "right",
    paddingBottom: 22,
  },
  plot: {
    position: "relative",
    display: "flex",
    alignItems: "flex-end",
    paddingBottom: 22,
    backgroundImage: `repeating-linear-gradient(to bottom, ${colors.line} 0 1px, transparent 1px 25%)`,
    backgroundPosition: "top",
    backgroundSize: "100% calc(100% - 22px)",
    backgroundRepeat: "no-repeat",
  },
  week: {
    gap: space.s3,
  },
  month: {
    gap: space.s1,
  },
  bar: {
    flex: 1,
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    alignItems: "center",
    position: "relative",
  },
  fill: {
    display: "block",
    width: "min(100%, 36px)",
    borderRadius: "6px 6px 2px 2px",
    backgroundColor: colors.accentFill,
    transitionProperty: "height",
    transitionDuration: motion.slow,
    transitionTimingFunction: motion.easeOut,
  },
  fillToday: {
    backgroundColor: colors.accent,
  },
  label: {
    position: "absolute",
    bottom: -22,
    height: 18,
    lineHeight: "18px",
    fontSize: text.xs2,
    color: colors.text3,
    fontStyle: "normal",
  },
  labelToday: {
    color: colors.text,
    fontWeight: weight.semibold,
  },
  value: {
    fontSize: text.xs2,
    color: colors.text2,
    fontWeight: weight.medium,
    marginBottom: space.s1,
  },
});

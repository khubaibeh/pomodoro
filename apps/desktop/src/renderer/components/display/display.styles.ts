import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const kv = stylex.create({
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.s3,
    minHeight: 40,
    fontSize: text.sm,
    color: colors.text2,
    borderTopWidth: { default: "1px", ":first-child": 0 },
    borderTopStyle: "solid",
    borderTopColor: colors.line,
  },
  value: {
    color: colors.text,
    fontWeight: weight.medium,
    textAlign: "right",
  },
});

export const stat = stylex.create({
  grid: {
    display: "grid",
    gridAutoFlow: "column",
    gridAutoColumns: "1fr",
    gap: space.s4,
  },
  value: {
    fontSize: text.xl,
    fontWeight: weight.semibold,
    letterSpacing: "-0.03em",
    lineHeight: 1.2,
    color: colors.text,
    whiteSpace: "nowrap",
  },
  compact: {
    fontSize: text.lg,
  },
  hero: {
    fontSize: text.xl3,
    letterSpacing: "-0.04em",
  },
  heroCell: {
    gridColumn: "span 2",
  },
  unit: {
    fontSize: text.sm,
    color: colors.text3,
    fontWeight: weight.medium,
    letterSpacing: 0,
    marginLeft: 2,
  },
  label: {
    fontSize: text.xs,
    color: colors.text2,
    marginTop: 2,
  },
});

export const meter = stylex.create({
  track: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfacePressed,
    overflow: "hidden",
  },
  thin: {
    height: 4,
  },
  fill: {
    display: "block",
    height: "100%",
    borderRadius: "inherit",
    backgroundColor: colors.accent,
    transitionProperty: "width",
    transitionDuration: motion.slow,
    transitionTimingFunction: motion.easeOut,
  },
  rest: {
    backgroundColor: colors.rest,
  },
});

export const kbd = stylex.create({
  key: {
    display: "inline-grid",
    placeItems: "center",
    minWidth: 20,
    height: 20,
    paddingInline: 5,
    borderRadius: radius.xs,
    backgroundColor: colors.surface,
    boxShadow: `inset 0 0 0 1px ${colors.lineStrong}, 0 1px 0 ${colors.lineStrong}`,
    fontFamily: "monospace",
    fontSize: text.xs2,
    fontWeight: weight.semibold,
    color: colors.text2,
    lineHeight: 1,
  },
});

export const meta = stylex.create({
  line: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    fontSize: text.xs,
    color: colors.text2,
  },
  sep: {
    width: 3,
    height: 3,
    borderRadius: "50%",
    backgroundColor: colors.text3,
  },
});

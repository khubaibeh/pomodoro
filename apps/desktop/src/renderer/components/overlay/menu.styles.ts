import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, shadows, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

const pop = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(-4px)" },
  to: { opacity: 1, transform: "none" },
});

export const menu = stylex.create({
  panel: {
    position: "fixed",
    inset: "auto",
    margin: 0,
    minWidth: 220,
    maxWidth: 320,
    padding: space.s1,
    borderWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    color: colors.text,
    boxShadow: shadows.s2,
    animationName: pop,
    animationDuration: motion.fast,
    animationTimingFunction: motion.easeOut,
  },
  item: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    width: "100%",
    minHeight: 36,
    paddingBlock: 6,
    paddingInline: "10px",
    borderRadius: radius.md,
    fontSize: text.sm,
    fontWeight: weight.medium,
    textAlign: "left",
    color: colors.text,
    backgroundColor: {
      default: "transparent",
      ":hover": colors.surfaceHover,
      ":focus-visible": colors.surfaceHover,
    },
  },
  icon: {
    color: colors.text2,
  },
  body: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
  },
  meta: {
    fontSize: text.xs,
    color: colors.text2,
    fontWeight: weight.regular,
  },
  check: {
    color: colors.accent,
  },
});

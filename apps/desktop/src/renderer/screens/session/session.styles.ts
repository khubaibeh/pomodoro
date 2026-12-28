import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, shadows, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

const short = "@media (max-height: 620px)";
const narrow = "@media (max-width: 820px)";

export const stage = stylex.create({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: { default: "22px", [short]: "14px" },
    paddingBlock: space.s6,
    paddingInline: space.s8,
    textAlign: "center",
    overflow: "hidden",
    position: "relative",
    minWidth: 0,
  },
  pill: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    padding: 3,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSunken,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  pillPart: {
    height: 28,
    paddingInline: space.s3,
    borderRadius: radius.full,
    fontSize: text.xs,
    fontWeight: weight.medium,
    color: colors.text2,
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  },
  pillButton: {
    backgroundColor: { default: "transparent", ":hover": colors.surfaceRaised },
    color: { default: colors.text2, ":hover": colors.text },
    boxShadow: { default: "none", ":hover": shadows.s1 },
  },
  pillSep: {
    width: 1,
    height: 14,
    backgroundColor: colors.lineStrong,
  },
  head: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    maxWidth: 560,
  },
  title: {
    margin: 0,
    fontSize: "28px",
    fontWeight: weight.semibold,
    letterSpacing: "-0.03em",
    lineHeight: 1.2,
    color: colors.text,
    display: "inline-flex",
    alignItems: "center",
    gap: space.s2,
    paddingBlock: 2,
    paddingInline: "10px",
    borderRadius: radius.md,
    textAlign: "center",
    textWrap: "balance",
    overflowWrap: "anywhere",
    transitionProperty: "background-color",
    transitionDuration: motion.fast,
  },
  titleButton: {
    fontWeight: weight.regular,
    backgroundColor: { default: "transparent", ":hover": colors.surfaceHover },
  },
  titleIcon: {
    color: colors.text3,
  },
  placeholder: {
    color: colors.text3,
  },
  note: {
    fontSize: text.sm,
    color: colors.text2,
    maxWidth: 360,
  },
  rounds: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: text.xs,
    color: colors.text2,
    fontWeight: weight.medium,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    backgroundColor: colors.surfacePressed,
    transitionProperty: "background-color, box-shadow",
    transitionDuration: motion.base,
  },
  dotPast: {
    backgroundColor: colors.accent,
  },
  dotPastRest: {
    backgroundColor: colors.rest,
  },
  dotNow: {
    backgroundColor: colors.accentSoft,
    boxShadow: `inset 0 0 0 2px ${colors.accent}`,
  },
  roundsLabel: {
    marginLeft: space.s1,
  },
  controls: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.s3,
  },
  mainButton: {
    minWidth: 156,
  },
  sideButton: {
    minWidth: { default: 96, [narrow]: 0 },
  },
  hints: {
    display: { default: "flex", [short]: "none" },
    alignItems: "center",
    gap: "14px",
    fontSize: text.xs,
    color: colors.text3,
  },
  hint: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  },
});

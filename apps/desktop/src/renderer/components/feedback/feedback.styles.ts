import * as stylex from "@stylexjs/stylex";
import { colors, radius, space, text } from "../../theme.stylex.ts";

const spin = stylex.keyframes({
  to: { transform: "rotate(360deg)" },
});

export { attrs } from "../../styles.ts";

export const empty = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    gap: space.s2,
    paddingBlock: space.s8,
    paddingInline: space.s6,
  },
  art: {
    display: "flex",
    marginBottom: -6,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    display: "grid",
    placeItems: "center",
    backgroundColor: colors.surfaceSunken,
    color: colors.text3,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  title: {
    fontSize: text.lg,
    marginTop: space.s2,
  },
  text: {
    fontSize: text.sm,
    maxWidth: 300,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: space.s2,
    marginTop: space.s3,
  },
});

export const notice = stylex.create({
  root: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    paddingBlock: "10px",
    paddingInline: space.s3,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
    fontSize: text.xs,
    color: colors.text2,
    lineHeight: 1.35,
    textAlign: "left",
  },
  icon: {
    color: colors.text3,
  },
  danger: { backgroundColor: colors.dangerSoft, boxShadow: "none", color: colors.danger },
  success: { backgroundColor: colors.successSoft, boxShadow: "none", color: colors.success },
  accent: { backgroundColor: colors.accentSoft, boxShadow: "none", color: colors.accentText },
  tonedIcon: { color: "currentColor" },
});

export const emblem = stylex.create({
  root: {
    width: 52,
    height: 52,
    borderRadius: radius.xl,
    display: "grid",
    placeItems: "center",
    marginInline: "auto",
    marginBottom: space.s4,
    flex: "none",
  },
  accent: {
    backgroundColor: colors.accentSoft,
    color: colors.accentText,
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
  },
  success: {
    backgroundColor: colors.successSoft,
    color: colors.success,
  },
  ink: {
    backgroundColor: "rgb(255 255 255 / 0.08)",
    color: colors.onInk,
  },
});

export const spinner = stylex.create({
  root: {
    width: 16,
    height: 16,
    borderRadius: "50%",
    borderWidth: 2,
    borderStyle: "solid",
    borderColor: colors.lineStrong,
    borderTopColor: colors.accent,
    animationName: spin,
    animationDuration: "0.9s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    flex: "none",
  },
});

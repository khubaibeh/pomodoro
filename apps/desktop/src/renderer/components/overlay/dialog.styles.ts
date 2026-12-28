import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, shadows, space, text } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

const rise = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(6px) scale(.98)" },
  to: { opacity: 1, transform: "none" },
});

const slide = stylex.keyframes({
  from: { transform: "translateY(100%)" },
  to: { transform: "none" },
});

const fade = stylex.keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

export const dialog = stylex.create({
  base: {
    width: "min(calc(100% - 48px), 420px)",
    maxWidth: "none",
    maxHeight: "calc(100dvh - 48px)",
    overflow: "auto",
    margin: "auto",
    borderWidth: 0,
    backgroundColor: colors.surfaceRaised,
    color: colors.text,
    borderRadius: radius.xl,
    boxShadow: shadows.s3,
    padding: space.s6,
    animationName: rise,
    animationDuration: motion.base,
    animationTimingFunction: motion.easeOut,
    outlineStyle: "none",
    "::backdrop": {
      backgroundColor: colors.scrim,
      animationName: fade,
      animationDuration: motion.base,
      opacity: "var(--scrim, 1)",
    },
  },
  wide: {
    width: "min(calc(100% - 48px), 480px)",
  },
  sheet: {
    width: "100%",
    maxHeight: "86%",
    marginBottom: 0,
    borderRadius: "24px 24px 0 0",
    paddingTop: "10px",
    paddingInline: space.s5,
    paddingBottom: space.s8,
    animationName: slide,
  },
  handle: {
    display: "block",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.lineStrong,
    marginInline: "auto",
    marginBottom: space.s4,
  },
  center: {
    textAlign: "center",
  },
  head: {
    display: "flex",
    alignItems: "flex-start",
    gap: space.s3,
    marginBottom: space.s4,
  },
  title: {
    fontSize: text.lg,
    flex: 1,
    paddingTop: "6px",
  },
  close: {
    marginRight: "-8px",
  },
  foot: {
    display: "flex",
    gap: space.s2,
    justifyContent: "flex-end",
    marginTop: space.s5,
  },
  footCenter: {
    justifyContent: "center",
  },
});

export const confirm = stylex.create({
  body: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  title: {
    fontSize: text.lg,
  },
  text: {
    marginTop: 6,
    fontSize: text.sm,
    color: colors.text2,
  },
});

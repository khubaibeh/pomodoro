import * as stylex from "@stylexjs/stylex";
import {
  colors,
  control,
  controlPad,
  motion,
  radius,
  space,
  text,
  weight,
} from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export type ButtonVariant =
  | "default"
  | "primary"
  | "accent"
  | "rest"
  | "ghost"
  | "outline"
  | "danger"
  | "dangerGhost"
  | "link";

export type ButtonSize = "sm" | "md" | "lg" | "xl";

export const button = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.s2,
    height: control.md,
    paddingBlock: 0,
    paddingInline: controlPad.md,
    borderRadius: radius.md,
    fontSize: text.sm,
    fontWeight: weight.semibold,
    whiteSpace: "nowrap",
    color: colors.text,
    backgroundColor: {
      default: colors.surfaceSunken,
      ":hover": colors.surfaceHover,
      ":active": colors.surfacePressed,
    },
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
    opacity: { default: 1, ":disabled": 0.42 },
    transform: { default: null, ":active": "scale(.98)", ":disabled": "none" },
    transitionProperty: "background-color, color, box-shadow, transform",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeOut,
  },
  primary: {
    backgroundColor: { default: colors.ink, ":hover": colors.inkHover },
    color: colors.onInk,
    boxShadow: "none",
  },
  accent: {
    backgroundColor: { default: colors.accent, ":hover": colors.accentHover },
    color: colors.onAccent,
    boxShadow: "none",
  },
  rest: {
    backgroundColor: colors.rest,
    color: "#fff",
    boxShadow: "none",
  },
  ghost: {
    backgroundColor: { default: "transparent", ":hover": colors.surfaceHover },
    color: { default: colors.text2, ":hover": colors.text },
    boxShadow: "none",
  },
  outline: {
    backgroundColor: { default: colors.surface, ":hover": colors.surfaceSunken },
    boxShadow: `inset 0 0 0 1px ${colors.lineStrong}`,
  },
  danger: {
    backgroundColor: colors.danger,
    color: "#fff",
    boxShadow: "none",
  },
  dangerGhost: {
    backgroundColor: { default: "transparent", ":hover": colors.dangerSoft },
    color: colors.danger,
    boxShadow: "none",
  },
  link: {
    backgroundColor: "transparent",
    boxShadow: "none",
    height: "auto",
    paddingInline: 0,
    color: colors.accentText,
    fontWeight: weight.medium,
    borderRadius: radius.xs,
    textDecoration: { default: "none", ":hover": "underline" },
    textUnderlineOffset: "3px",
    transform: "none",
  },
  sm: {
    height: control.sm,
    paddingInline: controlPad.sm,
    fontSize: text.xs,
    borderRadius: radius.sm,
    gap: "6px",
  },
  md: {},
  lg: {
    height: control.lg,
    paddingInline: controlPad.lg,
    fontSize: text.md,
    borderRadius: radius.lg,
  },
  xl: {
    height: control.xl,
    paddingInline: controlPad.xl,
    fontSize: text.lg,
    borderRadius: radius.xl,
  },
  block: {
    width: "100%",
  },
  square: {
    paddingInline: 0,
    flexShrink: 0,
  },
  squareSm: { width: control.sm },
  squareMd: { width: control.md },
  squareLg: { width: control.lg },
  squareXl: { width: control.xl },
});

export const buttonVariant = {
  default: null,
  primary: button.primary,
  accent: button.accent,
  rest: button.rest,
  ghost: button.ghost,
  outline: button.outline,
  danger: button.danger,
  dangerGhost: button.dangerGhost,
  link: button.link,
} as const satisfies Record<ButtonVariant, unknown>;

export const buttonSquare = {
  sm: button.squareSm,
  md: button.squareMd,
  lg: button.squareLg,
  xl: button.squareXl,
} as const satisfies Record<ButtonSize, unknown>;

export const buttonIconSize = { sm: 16, md: 16, lg: 18, xl: 20 } as const satisfies Record<
  ButtonSize,
  number
>;

export const squareIconSize = { sm: 16, md: 18, lg: 18, xl: 20 } as const satisfies Record<
  ButtonSize,
  number
>;

import * as stylex from "@stylexjs/stylex";
import {
  colors,
  control,
  leading,
  motion,
  radius,
  space,
  text,
  weight,
} from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const field = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    flex: 1,
  },
  label: {
    fontSize: text.xs,
    fontWeight: weight.medium,
    color: colors.text2,
    display: "flex",
    justifyContent: "space-between",
  },
  optional: {
    fontStyle: "normal",
    fontWeight: weight.regular,
    color: colors.text3,
  },
  wrap: {
    position: "relative",
    display: "block",
  },
  input: {
    display: "block",
    width: "100%",
    height: control.md,
    paddingBlock: 0,
    paddingInline: space.s3,
    margin: 0,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: {
      default: colors.lineStrong,
      ":hover": colors.inputHover,
      ":focus": colors.accent,
    },
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: "inherit",
    fontSize: text.md,
    letterSpacing: "inherit",
    outlineStyle: "none",
    boxShadow: { default: "none", ":focus": `0 0 0 3px ${colors.focus}` },
    transitionProperty: "border-color, box-shadow",
    transitionDuration: motion.fast,
    "::placeholder": {
      color: colors.text3,
    },
  },
  area: {
    height: "auto",
    paddingBlock: "9px",
    resize: "none",
    lineHeight: leading.base,
  },
  withSuffix: {
    paddingRight: 44,
  },
  withLead: {
    paddingLeft: 36,
  },
  invalid: {
    borderColor: colors.danger,
    boxShadow: `0 0 0 3px ${colors.dangerRing}`,
  },
  suffix: {
    position: "absolute",
    right: space.s3,
    top: "50%",
    translate: "0 -50%",
    color: colors.text3,
    fontSize: text.sm,
    pointerEvents: "none",
  },
  leadIcon: {
    position: "absolute",
    left: 11,
    top: "50%",
    translate: "0 -50%",
    color: colors.text3,
    pointerEvents: "none",
  },
  hint: {
    fontSize: text.xs,
    color: colors.text3,
  },
  row: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    columnGap: space.s3,
    rowGap: 6,
    alignItems: "start",
  },
  rowError: {
    gridColumn: "1 / -1",
  },
  error: {
    fontSize: text.xs,
    color: colors.danger,
    display: "flex",
    alignItems: "center",
    gap: 5,
    fontWeight: weight.medium,
  },
});

export const range = stylex.create({
  input: {
    width: "100%",
    height: 20,
    margin: 0,
    accentColor: colors.accent,
    cursor: "pointer",
    borderRadius: 4,
    outlineOffset: 2,
  },
});

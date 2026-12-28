import * as stylex from "@stylexjs/stylex";
import { colors, leading, motion, text, tracking, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export type XStyle = stylex.StyleXStyles;

export const common = stylex.create({
  focusRing: {
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: "3px",
    outlineColor: colors.focus,
    outlineOffset: 0,
  },
  pressable: {
    appearance: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    margin: 0,
    font: "inherit",
    letterSpacing: "inherit",
    color: "inherit",
    textAlign: "inherit",
    cursor: { default: "pointer", ":disabled": "not-allowed" },
  },
  overline: {
    fontSize: text.xs2,
    fontWeight: weight.semibold,
    letterSpacing: tracking.wide,
    textTransform: "uppercase",
    color: colors.text3,
    lineHeight: "16px",
  },
  caption: {
    fontSize: text.xs,
    color: colors.text2,
  },
  text2: {
    color: colors.text2,
  },
  text3: {
    color: colors.text3,
  },
  heading: {
    margin: 0,
    color: colors.text,
    fontWeight: weight.semibold,
    letterSpacing: tracking.tight,
    lineHeight: leading.tight,
    textWrap: "balance",
    overflowWrap: "anywhere",
  },
  paragraph: {
    margin: 0,
    color: colors.text2,
    textWrap: "pretty",
  },
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
  spacer: {
    flex: 1,
  },
  transitionColors: {
    transitionProperty: "background-color, color, box-shadow",
    transitionDuration: motion.fast,
  },
});

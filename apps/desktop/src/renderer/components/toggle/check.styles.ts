import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, text } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const check = stylex.create({
  mark: {
    width: 20,
    height: 20,
    borderRadius: "50%",
    boxShadow: {
      default: `inset 0 0 0 1.5px ${colors.lineStrong}`,
      [stylex.when.ancestor(":hover")]: `inset 0 0 0 1.5px ${colors.text3}`,
    },
    display: "grid",
    placeItems: "center",
    flex: "none",
    color: "transparent",
    backgroundColor: colors.surface,
    transform: { default: null, [stylex.when.ancestor(":active")]: "scale(.9)" },
    transitionProperty: "background-color, box-shadow, transform",
    transitionDuration: motion.base,
    transitionTimingFunction: motion.easeOut,
  },
  small: {
    width: 16,
    height: 16,
  },
  on: {
    backgroundColor: colors.success,
    boxShadow: "none",
    color: "#fff",
  },
  button: {
    width: 32,
    height: 32,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    flex: "none",
    margin: "-6px",
  },
});

export const step = stylex.create({
  row: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: 32,
    fontSize: text.sm,
    textAlign: "left",
    color: colors.text,
    borderRadius: radius.sm,
  },
  done: {
    color: colors.text3,
    textDecorationLine: "line-through",
  },
});

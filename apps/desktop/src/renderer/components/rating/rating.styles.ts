import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const rating = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: space.s3,
  },
  large: {
    flexDirection: "column",
    gap: space.s2,
  },
  stars: {
    display: "inline-flex",
    alignItems: "center",
    gap: 2,
  },
  star: {
    width: 30,
    height: 30,
    display: "grid",
    placeItems: "center",
    borderRadius: radius.sm,
    color: colors.starEmpty,
    flex: "none",
    transform: { default: null, ":hover": "scale(1.14)", ":active": "scale(.92)" },
    transitionProperty: "color, transform",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeSpring,
  },
  starMd: { width: 32, height: 32 },
  starLg: { width: 40, height: 40 },
  on: {
    color: colors.star,
  },
  svg: {
    display: "block",
    fill: "currentColor",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinejoin: "round",
  },
  label: {
    fontSize: text.sm,
    fontWeight: weight.medium,
    color: colors.text2,
    minWidth: 70,
  },
  labelLarge: {
    minWidth: 0,
    textAlign: "center",
    fontSize: text.md,
  },
  read: {
    display: "inline-flex",
    alignItems: "center",
    gap: 1,
  },
  readStar: {
    display: "grid",
    color: colors.starEmpty,
  },
  none: {
    color: colors.text3,
  },
});

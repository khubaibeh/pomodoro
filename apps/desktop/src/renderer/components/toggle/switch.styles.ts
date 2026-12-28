import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const switchTrack = stylex.create({
  track: {
    width: 34,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.lineStrong,
    padding: 2,
    flex: "none",
    display: "block",
    transitionProperty: "background-color",
    transitionDuration: motion.base,
  },
  on: {
    backgroundColor: colors.success,
  },
  knob: {
    display: "block",
    width: 16,
    height: 16,
    borderRadius: "50%",
    backgroundColor: "#fff",
    boxShadow: "0 1px 2px #0003",
    transitionProperty: "transform",
    transitionDuration: motion.base,
    transitionTimingFunction: motion.easeOut,
  },
  knobOn: {
    transform: "translateX(14px)",
  },
  button: {
    borderRadius: radius.full,
  },
});

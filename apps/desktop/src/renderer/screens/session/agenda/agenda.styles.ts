import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, space, text, weight } from "../../../theme.stylex.ts";

export { attrs } from "../../../styles.ts";

export const agenda = stylex.create({
  head: {
    marginBottom: 0,
  },
  title: {
    fontSize: text.lg,
  },
  stats: {
    marginTop: space.s5,
    paddingBottom: space.s5,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.line,
  },
  current: {
    marginTop: space.s5,
    padding: space.s4,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    transitionProperty: "background-color",
    transitionDuration: motion.slow,
  },
  currentRest: {
    backgroundColor: colors.restSoft,
  },
  currentHead: {
    display: "flex",
    alignItems: "flex-start",
    gap: space.s2,
    textAlign: "left",
    borderRadius: radius.sm,
  },
  currentTitle: {
    fontWeight: weight.semibold,
  },
  currentIcon: {
    color: colors.text3,
    marginTop: 2,
  },
  steps: {
    marginTop: space.s2,
    display: "flex",
    flexDirection: "column",
  },
  section: {
    marginTop: space.s6,
  },
  emptyCaption: {
    fontSize: text.xs,
    color: colors.text2,
    margin: 0,
  },
});

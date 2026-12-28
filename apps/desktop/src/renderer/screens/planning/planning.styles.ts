import * as stylex from "@stylexjs/stylex";
import { colors, controlPad, motion, radius, space, text } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

const pullToText = `calc(${controlPad.sm} * -1)`;

export const today = stylex.create({
  meter: {
    marginBottom: space.s4,
  },
  banner: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    alignItems: "center",
    columnGap: space.s4,
    rowGap: space.s2,
    paddingBlock: space.s4,
    paddingInline: space.s5,
    marginBottom: space.s4,
    borderRadius: radius.lg,
    backgroundColor: colors.restSoft,
  },
  bannerArt: {
    gridRow: "span 2",
    marginBlock: -8,
  },
  bannerTitle: {
    fontSize: text.lg,
  },
  bannerText: {
    fontSize: text.sm,
    marginTop: 2,
  },
  bannerAction: {
    justifySelf: "start",
    gridColumn: "2",
  },
  columns: {
    gridTemplateColumns: "28px minmax(0, 1fr) 92px 48px 56px 28px",
  },
  ring: {
    outlineStyle: { default: "none", ":has(button[data-open]:focus-visible)": "solid" },
    outlineWidth: "3px",
    outlineColor: colors.focus,
    outlineOffset: "-3px",
  },
  openCell: {
    display: "flex",
    alignSelf: "stretch",
    minWidth: 0,
  },
  open: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    textAlign: "left",
    alignSelf: "stretch",
    justifyContent: "center",
    minWidth: 0,
    outlineStyle: "none",
  },
  action: {
    opacity: {
      default: 0,
      [stylex.when.ancestor(":hover")]: 1,
      [stylex.when.ancestor(":focus-within")]: 1,
    },
    transitionProperty: "opacity",
    transitionDuration: motion.fast,
  },
  actionShown: {
    opacity: 1,
  },
});

export const steps = stylex.create({
  list: {
    marginTop: space.s2,
    display: "flex",
    flexDirection: "column",
  },
  add: {
    marginTop: space.s2,
    marginLeft: pullToText,
  },
  empty: {
    margin: 0,
    fontSize: text.xs,
    color: colors.text2,
  },
});

export const side = stylex.create({
  stats: {
    marginBlock: space.s5,
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: space.s2,
    marginTop: space.s6,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: space.s4,
  },
  formActions: {
    display: "flex",
    gap: space.s2,
    marginTop: space.s1,
  },
  grow: {
    flex: 1,
  },
});

export const habits = stylex.create({
  intro: {
    marginTop: -16,
    marginBottom: space.s5,
  },
  week: {
    display: "flex",
    gap: space.s1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.surfacePressed,
  },
  dotOn: {
    backgroundColor: colors.success,
  },
  dotToday: {
    boxShadow: `0 0 0 1.5px ${colors.surface}, 0 0 0 3px ${colors.lineStrong}`,
  },
  add: {
    marginTop: space.s2,
    marginLeft: pullToText,
  },
});

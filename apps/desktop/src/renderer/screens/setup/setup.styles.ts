import * as stylex from "@stylexjs/stylex";
import {
  colors,
  leading,
  motion,
  radius,
  shadows,
  space,
  text,
  weight,
} from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const presets = stylex.create({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: space.s3,
  },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    padding: space.s4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    boxShadow: { default: shadows.s1, ":hover": shadows.s2 },
    textAlign: "left",
    position: "relative",
    transitionProperty: "box-shadow",
    transitionDuration: motion.fast,
  },
  locked: {
    opacity: 0.55,
  },
  chosen: {
    boxShadow: `inset 0 0 0 2px ${colors.accent}, ${shadows.s1}`,
  },
  name: {
    fontSize: text.md,
    fontWeight: weight.semibold,
    lineHeight: leading.tight,
    paddingRight: space.s6,
  },
  tick: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 18,
    height: 18,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    backgroundColor: colors.accent,
    color: colors.onAccent,
  },
  bar: {
    display: "flex",
    gap: 3,
    height: 8,
  },
  segment: (grow: number) => ({
    flexGrow: grow,
    flexBasis: 0,
    borderRadius: 3,
  }),
  work: {
    backgroundColor: colors.accentFill,
  },
  rest: {
    backgroundColor: colors.restFill,
  },
  long: {
    backgroundColor: colors.rest,
  },
  add: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 112,
    color: colors.text2,
    fontSize: text.sm,
    fontWeight: weight.medium,
    backgroundColor: { default: "transparent", ":hover": colors.surfaceSunken },
    boxShadow: {
      default: `inset 0 0 0 1.5px ${colors.lineStrong}`,
      ":hover": `inset 0 0 0 1.5px ${colors.text3}`,
    },
  },
});

export const form = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: space.s4,
  },
  actions: {
    display: "flex",
    gap: space.s2,
    marginTop: space.s1,
  },
  action: {
    flex: 1,
  },
});

export const mix = stylex.create({
  row: {
    display: "grid",
    gridTemplateColumns: "32px minmax(0, 1fr) 44px 32px",
    alignItems: "center",
    gap: space.s3,
    paddingBlock: "12px",
    borderTopWidth: { default: 1, ":first-child": 0 },
    borderTopStyle: "solid",
    borderTopColor: colors.line,
  },
  icon: {
    gridColumn: "1",
    gridRow: "1 / span 2",
  },
  name: {
    gridColumn: "2",
    fontSize: text.sm,
    fontWeight: weight.medium,
  },
  slider: {
    gridColumn: "2",
    display: "flex",
  },
  level: {
    gridColumn: "3",
    gridRow: "1 / span 2",
    textAlign: "right",
    fontSize: text.sm,
    color: colors.text2,
  },
  preview: {
    gridColumn: "4",
    gridRow: "1 / span 2",
  },
});

export const page = stylex.create({
  notice: {
    marginTop: space.s4,
  },
  alert: {
    marginBottom: space.s3,
  },
});

export const blocked = stylex.create({
  dialog: {
    position: "fixed",
    inset: 0,
    width: "100vw",
    height: "100dvh",
    maxWidth: "none",
    maxHeight: "none",
    margin: 0,
    padding: space.s6,
    borderWidth: 0,
    display: "grid",
    placeItems: "center",
    backgroundColor: colors.ink,
    color: colors.onInk,
    "::backdrop": {
      backgroundColor: colors.ink,
    },
  },
  body: {
    width: "100%",
    maxWidth: 360,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  },
  title: {
    fontSize: text.xl2,
    color: colors.onInk,
  },
  text: {
    marginTop: space.s2,
    color: `color-mix(in srgb, ${colors.onInk} 70%, transparent)`,
  },
  card: {
    width: "100%",
    marginBlock: space.s5,
    padding: space.s5,
    borderRadius: radius.lg,
    backgroundColor: "rgb(255 255 255 / 0.06)",
    textAlign: "left",
  },
  overline: {
    color: "rgb(255 255 255 / 0.5)",
  },
  task: {
    display: "block",
    fontSize: text.lg,
    fontWeight: weight.semibold,
  },
  left: {
    marginTop: 2,
    fontSize: text.sm,
    color: "rgb(255 255 255 / 0.63)",
  },
});

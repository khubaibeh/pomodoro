import * as stylex from "@stylexjs/stylex";
import { colors, radius, space, text, weight } from "../../../theme.stylex.ts";

export { attrs } from "../../../styles.ts";

export const head = stylex.create({
  row: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.s4,
    marginBottom: space.s6,
  },
  days: {
    display: "flex",
    alignItems: "center",
    gap: space.s2,
  },
  title: {
    minWidth: 150,
    textAlign: "center",
    fontSize: text.xl,
    whiteSpace: "nowrap",
  },
});

export const table = stylex.create({
  columns: {
    gridTemplateColumns: "minmax(0, 1fr) 104px 76px 52px",
  },
  ring: {
    position: "relative",
    cursor: "pointer",
    outlineStyle: { default: "none", ":has(button[data-open]:focus-visible)": "solid" },
    outlineWidth: "3px",
    outlineColor: colors.focus,
    outlineOffset: "-3px",
  },
  open: {
    textAlign: "left",
    outlineStyle: "none",
    "::after": {
      content: "''",
      position: "absolute",
      inset: 0,
    },
  },
  live: {
    backgroundImage: `linear-gradient(90deg, ${colors.accentSoft}, transparent 70%)`,
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    minWidth: 0,
  },
  meta: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    fontSize: text.xs,
    color: colors.text2,
  },
  total: {
    color: colors.text,
    fontWeight: weight.semibold,
  },
  empty: {
    marginTop: space.s4,
  },
});

export const timeline = stylex.create({
  root: {
    position: "relative",
    height: 56,
    marginBottom: space.s6,
  },
  track: {
    position: "absolute",
    left: space.s3,
    right: space.s3,
    top: space.s2,
    height: 24,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSunken,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  block: {
    position: "absolute",
    top: 3,
    bottom: 3,
    borderRadius: radius.xs,
    minWidth: 4,
    backgroundColor: colors.accentFill,
  },
  manual: {
    backgroundColor: colors.info,
    opacity: 0.55,
  },
  early: {
    backgroundColor: colors.warning,
    opacity: 0.5,
  },
  live: {
    backgroundColor: colors.accent,
  },
  axis: {
    position: "absolute",
    left: space.s3,
    right: space.s3,
    top: 38,
    display: "flex",
    justifyContent: "space-between",
    fontSize: text.xs2,
    color: colors.text3,
  },
});

export const side = stylex.create({
  hero: {
    marginTop: space.s5,
    marginBottom: space.s4,
  },
  badges: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: space.s2,
    marginTop: space.s2,
  },
  facts: {
    marginTop: space.s5,
  },
  ratingNote: {
    marginTop: 6,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: space.s4,
  },
  actions: {
    display: "flex",
    gap: space.s2,
    marginTop: space.s1,
  },
  grow: {
    flex: 1,
  },
  tools: {
    display: "flex",
    alignItems: "center",
    gap: space.s2,
    marginTop: space.s4,
  },
});

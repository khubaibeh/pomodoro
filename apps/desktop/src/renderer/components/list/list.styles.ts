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

export type ListVariant = "plain" | "inset" | "card" | "cards" | "compact";

export const list = stylex.create({
  base: {
    display: "flex",
    flexDirection: "column",
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  inset: {
    gap: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    boxShadow: shadows.s1,
    paddingInline: space.s4,
  },
  cards: {
    gap: space.s2,
  },
});

export const item = stylex.create({
  dense: {
    minHeight: 48,
    paddingBlock: 8,
  },
  compact: {
    minHeight: 40,
    paddingBlock: 6,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: space.s3,
    width: "100%",
    minHeight: 52,
    paddingBlock: "10px",
    paddingInline: 0,
    textAlign: "left",
    color: colors.text,
    borderRadius: 0,
    transitionProperty: "background-color",
    transitionDuration: motion.fast,
  },
  card: {
    minHeight: 0,
    paddingBlock: 12,
    paddingInline: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    boxShadow: shadows.s1,
  },
  bodyTight: {
    gap: 0,
  },
  divided: {
    borderTopWidth: { default: "1px", ":first-child": 0 },
    borderTopStyle: "solid",
    borderTopColor: colors.line,
  },
  inset: {
    paddingBlock: space.s2,
    paddingInline: "10px",
    borderRadius: radius.md,
    minHeight: 44,
  },
  insetPress: {
    backgroundColor: { default: "transparent", ":hover": colors.surfaceHover },
  },
  insetCurrent: {
    backgroundColor: colors.accentSoft,
  },
  settings: {
    minHeight: 48,
    paddingBlock: space.s2,
  },
  lead: {
    display: "grid",
    placeItems: "center",
    flex: "none",
    color: colors.text2,
  },
  leadIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
    display: "grid",
    placeItems: "center",
    color: colors.text2,
    flex: "none",
  },
  body: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    minWidth: 0,
  },
  grow: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    textAlign: "left",
    alignSelf: "stretch",
    justifyContent: "center",
    borderRadius: radius.sm,
    minWidth: 0,
  },
  title: {
    fontSize: text.md,
    fontWeight: weight.medium,
    lineHeight: leading.snug,
    overflowWrap: "anywhere",
  },
  titleCompact: {
    fontSize: text.sm,
    fontWeight: weight.regular,
  },
  titleDone: {
    color: colors.text3,
    textDecorationLine: "line-through",
    textDecorationColor: colors.lineStrong,
  },
  meta: {
    fontSize: text.xs,
    color: colors.text2,
    display: "flex",
    alignItems: "center",
    gap: "6px",
    flexWrap: "wrap",
  },
  trail: {
    display: "flex",
    alignItems: "center",
    gap: space.s2,
    color: colors.text2,
    fontSize: text.sm,
    flex: "none",
  },
  chevron: {
    color: {
      default: colors.text3,
      [stylex.when.ancestor(":hover")]: colors.text2,
    },
  },
  dot: {
    color: colors.text3,
  },
});

export const hoverMarker = stylex.defaultMarker();

export const section = stylex.create({
  head: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.s3,
    marginBottom: space.s2,
    minHeight: 28,
  },
  title: {
    fontSize: text.md,
  },
  sub: {
    marginTop: 2,
    fontSize: text.xs,
    color: colors.text2,
  },
  titleLarge: {
    fontSize: text.lg,
  },
});

export const table = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
  },
  grid: {
    display: "grid",
    alignItems: "center",
    gap: space.s3,
    paddingInline: space.s3,
  },
  thead: {
    height: 36,
    fontSize: text.xs,
    fontWeight: weight.medium,
    color: colors.text3,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.line,
  },
  row: {
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.line,
    fontSize: text.sm,
    color: colors.text2,
    backgroundColor: { default: "transparent", ":hover": colors.surfaceSunken },
    transitionProperty: "background-color",
    transitionDuration: motion.fast,
  },
  current: {
    backgroundColor: { default: colors.accentSoft, ":hover": colors.accentSoft },
  },
  title: {
    color: colors.text,
    fontSize: text.md,
    fontWeight: weight.medium,
    lineHeight: leading.snug,
    overflowWrap: "anywhere",
  },
  titleDone: {
    color: colors.text3,
    textDecorationLine: "line-through",
    textDecorationColor: colors.lineStrong,
  },
  end: {
    textAlign: "right",
    justifySelf: "end",
  },
});

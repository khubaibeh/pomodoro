import * as stylex from "@stylexjs/stylex";
import { colors, radius, shadows, space, text } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

const compact = "@media (max-width: 960px)";
const narrow = "@media (max-width: 820px)";

export const layout = stylex.create({
  page: {
    flex: 1,
    overflow: "auto",
    paddingTop: "28px",
    paddingInline: { default: "36px", [compact]: "24px", [narrow]: "20px" },
    paddingBottom: space.s10,
    scrollbarWidth: "thin",
    scrollbarColor: `${colors.lineStrong} transparent`,
  },
  center: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  narrow: {
    maxWidth: 560,
    marginInline: "auto",
  },
  head: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.s4,
    marginBottom: space.s6,
  },
  title: {
    fontSize: text.xl2,
  },
  sub: {
    fontSize: text.sm,
    color: colors.text2,
    marginTop: space.s1,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: space.s2,
  },
  inspector: {
    width: { default: 312, [compact]: 280, [narrow]: 256 },
    flex: "none",
    borderLeftWidth: 1,
    borderLeftStyle: "solid",
    borderLeftColor: colors.line,
    overflow: "auto",
    padding: space.s6,
    backgroundColor: colors.surface,
    scrollbarWidth: "thin",
    scrollbarColor: `${colors.lineStrong} transparent`,
  },
  inspectorTitle: {
    fontSize: text.lg,
  },
  inspectorTitleUnder: {
    marginTop: space.s1,
  },
  inspectorCaption: {
    marginTop: 0,
  },
  section: {
    marginTop: space.s8,
  },
  sectionTight: {
    marginTop: space.s6,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    boxShadow: shadows.s1,
    padding: space.s5,
  },
  cardSunken: {
    backgroundColor: colors.surfaceSunken,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  cardAccent: {
    backgroundColor: colors.accentSoft,
    boxShadow: "none",
  },
  cardRest: {
    backgroundColor: colors.restSoft,
    boxShadow: "none",
  },
  cardCenter: {
    textAlign: "center",
  },
});

export const captionSpacing = stylex.create({
  base: {
    marginBottom: space.s5,
  },
  form: {
    marginTop: space.s1,
    marginBottom: space.s5,
  },
  snug: {
    marginBottom: space.s4,
  },
  tight: {
    marginBottom: space.s3,
  },
});

import * as stylex from "@stylexjs/stylex";
import { colors, radius, shadows, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const groups = stylex.create({
  group: {
    marginTop: { default: space.s4, ":first-child": 0 },
  },
  label: {
    marginBottom: space.s2,
    marginLeft: 2,
  },
  dangerIcon: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
  },
  notice: {
    marginTop: space.s3,
  },
});

export const pair = stylex.create({
  grid: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    gap: space.s8,
    alignItems: "center",
  },
  qr: {
    width: 148,
    aspectRatio: "1",
    display: "grid",
    gridTemplateColumns: "repeat(21, 1fr)",
    padding: 10,
    backgroundColor: "#ffffff",
    borderRadius: radius.lg,
    boxShadow: shadows.s1,
  },
  cell: {
    backgroundColor: "#22201d",
  },
  steps: {
    display: "flex",
    flexDirection: "column",
    gap: space.s4,
  },
  step: {
    display: "grid",
    gridTemplateColumns: "24px minmax(0, 1fr)",
    gap: space.s3,
    fontSize: text.sm,
    color: colors.text2,
  },
  number: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    backgroundColor: colors.surfaceSunken,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
    display: "grid",
    placeItems: "center",
    fontSize: text.xs,
    fontWeight: weight.semibold,
    color: colors.text,
  },
  stepTitle: {
    display: "block",
    marginBottom: 2,
    color: colors.text,
    fontWeight: weight.semibold,
  },
  waiting: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: space.s5,
    fontSize: text.sm,
    color: colors.text2,
  },
  device: {
    display: "flex",
    alignItems: "center",
    gap: space.s4,
  },
  deviceIcon: {
    width: 48,
    height: 48,
    flex: "none",
    borderRadius: radius.lg,
    display: "grid",
    placeItems: "center",
    backgroundColor: colors.successSoft,
    color: colors.success,
  },
  deviceBody: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  divider: {
    height: 1,
    borderWidth: 0,
    marginBlock: space.s4,
    backgroundColor: colors.line,
  },
});

export const unlock = stylex.create({
  price: {
    display: "flex",
    alignItems: "baseline",
    gap: space.s2,
    marginBlock: space.s2,
  },
  amount: {
    fontSize: text.xl4,
    fontWeight: weight.bold,
    letterSpacing: "-0.05em",
    lineHeight: 1,
  },
  features: {
    marginTop: space.s3,
  },
  buy: {
    marginTop: space.s5,
  },
  ownedTitle: {
    fontSize: text.xl,
  },
  ownedText: {
    marginTop: 6,
    color: colors.text2,
  },
  ownedList: {
    marginTop: space.s5,
  },
  featureLead: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    backgroundColor: colors.successSoft,
    color: colors.success,
  },
});

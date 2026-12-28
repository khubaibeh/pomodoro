import * as stylex from "@stylexjs/stylex";
import { colors, motion, radius, shadows, space, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export const scene = stylex.create({
  stage: {
    position: "relative",
    height: 260,
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundImage: `linear-gradient(180deg, ${colors.roomWall} 0 62%, ${colors.roomFloor} 62% 100%)`,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
  },
  locked: {
    opacity: 0.25,
    filter: "grayscale(1)",
  },
  item: {
    transitionProperty: "opacity, filter",
    transitionDuration: motion.slow,
    transitionTimingFunction: motion.easeOut,
  },
  window: {
    position: "absolute",
    top: 28,
    left: 40,
    width: 96,
    height: 80,
    borderRadius: 10,
    backgroundImage: "linear-gradient(160deg, #cfe8f3, #f6e3c9)",
    boxShadow: `inset 0 0 0 5px color-mix(in srgb, ${colors.surfaceRaised} 55%, transparent), 0 0 0 1px #0000000d`,
    "::after": {
      content: '""',
      position: "absolute",
      top: 5,
      bottom: 5,
      left: 45,
      right: 46,
      backgroundColor: "#ffffff88",
    },
  },
  shelf: {
    position: "absolute",
    top: 56,
    right: 48,
    width: 110,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#d8b894",
    "::before": {
      content: '""',
      position: "absolute",
      bottom: 8,
      left: 14,
      width: 18,
      height: 28,
      borderRadius: "3px 3px 0 0",
      backgroundColor: "#7d68d4aa",
    },
    "::after": {
      content: '""',
      position: "absolute",
      bottom: 8,
      left: 36,
      width: 18,
      height: 22,
      borderRadius: "3px 3px 0 0",
      backgroundColor: "#2f8bb5aa",
    },
  },
  plant: {
    position: "absolute",
    bottom: 58,
    right: 64,
    width: 30,
    height: 30,
    borderRadius: "6px 6px 10px 10px",
    backgroundColor: "#c9835a",
    "::before": {
      content: '""',
      position: "absolute",
      bottom: 24,
      left: -8,
      width: 46,
      height: 40,
      borderRadius: "50% 50% 40% 40%",
      backgroundColor: "#7fb27a",
    },
  },
  lamp: {
    position: "absolute",
    bottom: 58,
    left: 70,
    width: 8,
    height: 50,
    borderRadius: 3,
    backgroundColor: "#a08a74",
    "::before": {
      content: '""',
      position: "absolute",
      top: -16,
      left: -14,
      width: 36,
      height: 22,
      borderRadius: "18px 18px 4px 4px",
      backgroundColor: "#f2c35b",
    },
  },
  clock: {
    position: "absolute",
    top: 30,
    left: "50%",
    width: 30,
    height: 30,
    marginLeft: -15,
    borderRadius: "50%",
    backgroundColor: "#fffaf3",
    boxShadow: "inset 0 0 0 3px #a08a74",
    "::after": {
      content: '""',
      position: "absolute",
      top: 7,
      left: 14,
      width: 2,
      height: 9,
      borderRadius: 1,
      backgroundColor: "#6b5b4b",
    },
  },
  sprite: {
    marginBottom: 18,
  },
});

export const progress = stylex.create({
  root: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: "8px 12px",
    alignItems: "end",
    marginTop: space.s5,
  },
  title: {
    marginTop: 2,
    fontSize: text.lg,
  },
  meter: {
    gridColumn: "1 / -1",
    height: 8,
  },
  note: {
    marginTop: space.s3,
  },
});

export const pets = stylex.create({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: space.s2,
  },
  pet: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    boxShadow: { default: shadows.s1, ":hover": shadows.s2 },
    fontSize: text.xs,
    fontWeight: weight.medium,
    color: colors.text2,
  },
  chosen: {
    boxShadow: `inset 0 0 0 2px ${colors.accent}`,
    color: colors.text,
  },
});

export const items = stylex.create({
  owned: {
    backgroundColor: colors.accentSoft,
    color: colors.accentText,
  },
  locked: {
    backgroundColor: colors.surfaceSunken,
    color: colors.text3,
  },
});

export const unlocked = stylex.create({
  body: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  sprite: {
    display: "block",
    marginTop: -12,
  },
  title: {
    marginTop: space.s1,
    fontSize: text.xl,
  },
  text: {
    marginTop: 6,
    fontSize: text.sm,
    color: colors.text2,
  },
});

import * as stylex from "@stylexjs/stylex";
import { colors, radius, text, weight } from "../../theme.stylex.ts";

export { attrs } from "../../styles.ts";

export type BadgeTone = "neutral" | "success" | "warning" | "info" | "accent" | "rest";

export const badge = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    height: 22,
    paddingInline: "8px",
    borderRadius: radius.full,
    fontSize: text.xs,
    fontWeight: weight.medium,
    backgroundColor: colors.surfaceSunken,
    color: colors.text2,
    whiteSpace: "nowrap",
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
    lineHeight: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    backgroundColor: "currentColor",
    flex: "none",
  },
  success: { backgroundColor: colors.successSoft, color: colors.success, boxShadow: "none" },
  warning: { backgroundColor: colors.warningSoft, color: colors.warning, boxShadow: "none" },
  info: { backgroundColor: colors.infoSoft, color: colors.info, boxShadow: "none" },
  accent: { backgroundColor: colors.accentSoft, color: colors.accentText, boxShadow: "none" },
  rest: { backgroundColor: colors.restSoft, color: colors.restText, boxShadow: "none" },
});

export const badgeTone = {
  neutral: null,
  success: badge.success,
  warning: badge.warning,
  info: badge.info,
  accent: badge.accent,
  rest: badge.rest,
} as const satisfies Record<BadgeTone, unknown>;

export const tag = stylex.create({
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    fontSize: text.xs,
    color: colors.text2,
    whiteSpace: "nowrap",
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 3,
    flex: "none",
  },
  podcast: { backgroundColor: colors.tagPodcast },
  studio: { backgroundColor: colors.tagStudio },
  personal: { backgroundColor: colors.tagPersonal },
  other: { backgroundColor: colors.tagOther },
});

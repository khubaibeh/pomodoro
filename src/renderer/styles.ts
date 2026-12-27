import * as stylex from "@stylexjs/stylex";
import { colors, fonts, space } from "./theme.stylex.ts";

export const attrs = stylex.attrs;

export const styles = stylex.create({
  screen: {
    display: "grid",
    placeItems: "center",
    minHeight: "100vh",
    padding: space.s8,
    fontFamily: fonts.sans,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  greeting: {
    margin: 0,
    fontSize: "2.5rem",
    fontWeight: 600,
    letterSpacing: "-0.02em",
  },
});

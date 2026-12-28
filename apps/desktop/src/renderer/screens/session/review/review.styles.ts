import * as stylex from "@stylexjs/stylex";
import { space, text } from "../../../theme.stylex.ts";

export { attrs } from "../../../styles.ts";

export const review = stylex.create({
  root: {
    width: "min(100%, 460px)",
    margin: "auto",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  },
  sprite: {
    marginTop: "-8px",
    marginBottom: 2,
  },
  title: {
    fontSize: text.xl2,
    marginTop: "6px",
  },
  meta: {
    marginTop: "6px",
  },
  rating: {
    marginTop: space.s6,
    marginBottom: space.s5,
  },
  form: {
    width: "100%",
    textAlign: "left",
    display: "flex",
    flexDirection: "column",
    gap: space.s4,
  },
  actions: {
    display: "flex",
    gap: space.s2,
    marginTop: space.s2,
  },
  action: {
    flex: 1,
  },
  notice: {
    marginTop: space.s4,
    width: "100%",
  },
});

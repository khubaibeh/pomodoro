import * as stylex from "@stylexjs/stylex";
import { colors, space, text } from "../../../theme.stylex.ts";

export { attrs } from "../../../styles.ts";

export const choose = stylex.create({
  search: {
    marginBottom: space.s3,
  },
  list: {
    marginInline: "-10px",
  },
  check: {
    color: colors.accent,
  },
  empty: {
    fontSize: text.xs,
    color: colors.text2,
    paddingBlock: space.s2,
    paddingInline: "10px",
    margin: 0,
  },
});

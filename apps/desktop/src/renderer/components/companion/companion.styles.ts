import * as stylex from "@stylexjs/stylex";

export { attrs } from "../../styles.ts";

export const companion = stylex.create({
  host: {
    display: "inline-block",
    flex: "none",
    position: "relative",
    aspectRatio: "1",
    verticalAlign: "middle",
    overflow: "hidden",
    isolation: "isolate",
    pointerEvents: "none",
  },
});

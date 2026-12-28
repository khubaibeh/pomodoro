<script lang="ts">
  import type { Snippet } from "svelte";
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, layout } from "./layout.styles.ts";

  type Props = {
    tone?: "raised" | "sunken" | "accent" | "rest" | undefined;
    align?: "start" | "center" | undefined;
    xstyle?: XStyle | undefined;
    children: Snippet;
  };

  let { tone = "raised", align = "start", xstyle, children }: Props = $props();

  const tones = {
    raised: null,
    sunken: layout.cardSunken,
    accent: layout.cardAccent,
    rest: layout.cardRest,
  } as const;
</script>

<div {...attrs(layout.card, tones[tone], align === "center" && layout.cardCenter, xstyle)}>
  {@render children()}
</div>

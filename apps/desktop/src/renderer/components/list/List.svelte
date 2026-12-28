<script lang="ts">
  import type { Snippet } from "svelte";
  import type { XStyle } from "../shared/common.styles.ts";
  import { provideListVariant } from "./list-context.ts";
  import { attrs, list, type ListVariant } from "./list.styles.ts";

  type Props = {
    variant?: ListVariant | undefined;
    label?: string | undefined;
    xstyle?: XStyle | undefined;
    children: Snippet;
  };

  let { variant = "plain", label, xstyle, children }: Props = $props();
  provideListVariant(() => variant);
</script>

<div
  role={label ? "group" : undefined}
  aria-label={label}
  {...attrs(
    list.base,
    variant === "inset" && list.inset,
    variant === "card" && list.card,
    variant === "cards" && list.cards,
    xstyle,
  )}
>
  {@render children()}
</div>

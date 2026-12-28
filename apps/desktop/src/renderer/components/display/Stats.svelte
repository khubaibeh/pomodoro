<script lang="ts">
  import type { Snippet } from "svelte";
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, stat } from "./display.styles.ts";

  type Props = { children: Snippet; xstyle?: XStyle };

  let { children, xstyle }: Props = $props();
</script>

<div {...attrs(stat.grid, xstyle)}>{@render children()}</div>

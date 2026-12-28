<script lang="ts">
  import type { Snippet } from "svelte";
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, meta } from "./display.styles.ts";

  type Props = { parts: ReadonlyArray<Snippet>; xstyle?: XStyle | undefined };

  let { parts, xstyle }: Props = $props();
</script>

{#if parts.length > 0}
  <div {...attrs(meta.line, xstyle)}>
    {#each parts as part, i (i)}
      {#if i > 0}<span aria-hidden="true" {...attrs(meta.sep)}></span>{/if}
      {@render part()}
    {/each}
  </div>
{/if}

<script lang="ts">
  import type { Snippet } from "svelte";
  import { common } from "../shared/common.styles.ts";
  import { attrs, section } from "./list.styles.ts";

  type Props = {
    title: string;
    sub?: string | undefined;
    size?: "md" | "lg" | undefined;
    action?: Snippet | undefined;
  };

  let { title, sub, size = "md", action }: Props = $props();
</script>

<div {...attrs(section.head)}>
  <div>
    {#if size === "lg"}
      <h2 {...attrs(common.heading, section.titleLarge)}>{title}</h2>
    {:else}
      <h3 {...attrs(common.heading, section.title)}>{title}</h3>
    {/if}
    {#if sub}<div {...attrs(section.sub)}>{sub}</div>{/if}
  </div>
  {#if action}{@render action()}{/if}
</div>

<script lang="ts">
  import type { Snippet } from "svelte";
  import SectionHead from "../list/SectionHead.svelte";
  import { attrs, layout } from "./layout.styles.ts";

  type Props = {
    title?: string | undefined;
    action?: Snippet | undefined;
    space?: "md" | "sm" | undefined;
    children: Snippet;
  };

  let { title, action, space = "md", children }: Props = $props();
</script>

<div {...attrs(space === "sm" ? layout.sectionTight : layout.section)}>
  {#if title}<SectionHead {title} {action} />{/if}
  {@render children()}
</div>

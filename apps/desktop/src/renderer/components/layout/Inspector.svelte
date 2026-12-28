<script lang="ts">
  import type { Snippet } from "svelte";
  import { common } from "../shared/common.styles.ts";
  import { attrs, captionSpacing, layout } from "./layout.styles.ts";

  type Props = {
    label: string;
    overline?: string | undefined;
    title?: string | undefined;
    caption?: string | undefined;
    spacing?: "base" | "form" | "snug" | "tight";
    children: Snippet;
  };

  let { label, overline, title, caption, spacing = "base", children }: Props = $props();
</script>

<aside aria-label={label} {...attrs(layout.inspector)}>
  {#if overline !== undefined}<div {...attrs(common.overline)}>{overline}</div>{/if}
  {#if title}
    <h2
      {...attrs(
        common.heading,
        layout.inspectorTitle,
        overline !== undefined && layout.inspectorTitleUnder,
      )}
    >
      {title}
    </h2>
  {/if}
  {#if caption}
    <p {...attrs(common.caption, layout.inspectorCaption, captionSpacing[spacing])}>{caption}</p>
  {/if}
  {@render children()}
</aside>

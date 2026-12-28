<script lang="ts">
  import type { Snippet } from "svelte";
  import { common } from "../shared/common.styles.ts";
  import { attrs, layout } from "./layout.styles.ts";

  type Props = {
    title?: string | undefined;
    sub?: string | undefined;
    width?: "full" | "narrow" | undefined;
    align?: "start" | "center" | undefined;
    actions?: Snippet | undefined;
    children: Snippet;
  };

  let { title, sub, width = "full", align = "start", actions, children }: Props = $props();
</script>

<section aria-label={title} {...attrs(layout.page, align === "center" && layout.center)}>
  <div {...attrs(width === "narrow" && layout.narrow)}>
    {#if title}
      <div {...attrs(layout.head)}>
        <div>
          <h1 {...attrs(common.heading, layout.title)}>{title}</h1>
          {#if sub}<p {...attrs(layout.sub)}>{sub}</p>{/if}
        </div>
        {#if actions}<div {...attrs(layout.actions)}>{@render actions()}</div>{/if}
      </div>
    {/if}
    {@render children()}
  </div>
</section>

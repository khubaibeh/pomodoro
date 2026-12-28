<script lang="ts">
  import type { Snippet } from "svelte";
  import { common, type XStyle } from "../shared/common.styles.ts";
  import { readListVariant } from "./list-context.ts";
  import { attrs, hoverMarker, item } from "./list.styles.ts";

  type Props = {
    title: string;
    meta?: Snippet | undefined;
    lead?: Snippet | undefined;
    trail?: Snippet | undefined;
    done?: boolean | undefined;
    current?: boolean | undefined;
    switchOn?: boolean | undefined;
    onclick?: (() => void) | undefined;
    xstyle?: XStyle | undefined;
  };

  let {
    title,
    meta,
    lead,
    trail,
    done = false,
    current = false,
    switchOn,
    onclick,
    xstyle,
  }: Props = $props();
  const variant = readListVariant();
  const inset = $derived(variant() === "inset");
  const dense = $derived(variant() === "card");
  const compact = $derived(variant() === "compact");
  const cards = $derived(variant() === "cards");
</script>

{#snippet content()}
  {#if lead}<span {...attrs(item.lead)}>{@render lead()}</span>{/if}
  <span {...attrs(item.body, cards && item.bodyTight)}>
    <span {...attrs(item.title, compact && item.titleCompact, done && item.titleDone)}>
      {title}
    </span>
    {#if meta}<span {...attrs(item.meta)}>{@render meta()}</span>{/if}
  </span>
  {#if trail}<span {...attrs(item.trail)}>{@render trail()}</span>{/if}
{/snippet}

{#if onclick}
  <button
    type="button"
    role={switchOn === undefined ? undefined : "switch"}
    aria-checked={switchOn}
    aria-current={current ? "true" : undefined}
    {onclick}
    {...attrs(
      hoverMarker,
      common.pressable,
      common.focusRing,
      item.row,
      dense && item.dense,
      compact && item.compact,
      !inset && !cards && item.divided,
      cards && item.card,
      inset && item.inset,
      inset && item.insetPress,
      inset && current && item.insetCurrent,
      xstyle,
    )}
  >
    {@render content()}
  </button>
{:else}
  <div
    {...attrs(
      item.row,
      dense && item.dense,
      compact && item.compact,
      !inset && !cards && item.divided,
      cards && item.card,
      inset && item.inset,
      inset && current && item.insetCurrent,
      xstyle,
    )}
  >
    {@render content()}
  </div>
{/if}

<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import type { IconName } from "../icon/icons.ts";
  import Item from "./Item.svelte";
  import LeadIcon from "./LeadIcon.svelte";
  import SwitchTrack from "../toggle/SwitchTrack.svelte";

  type Props = {
    title: string;
    on: boolean;
    onchange: (on: boolean) => void;
    meta?: string | undefined;
    icon?: IconName | undefined;
    xstyle?: XStyle | undefined;
  };

  let { title, on, onchange, meta, icon, xstyle }: Props = $props();
</script>

{#snippet leadIcon()}
  {#if icon}<LeadIcon name={icon} />{/if}
{/snippet}
{#snippet metaText()}{meta}{/snippet}
{#snippet track()}<SwitchTrack {on} />{/snippet}

<Item
  {title}
  switchOn={on}
  onclick={() => onchange(!on)}
  lead={icon ? leadIcon : undefined}
  meta={meta ? metaText : undefined}
  trail={track}
  {xstyle}
/>

<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";
  import Item from "./Item.svelte";
  import LeadIcon from "./LeadIcon.svelte";
  import { item } from "./list.styles.ts";

  type Props = {
    title: string;
    onclick: () => void;
    meta?: string | undefined;
    value?: string | undefined;
    icon?: IconName | undefined;
    xstyle?: XStyle | undefined;
  };

  let { title, onclick, meta, value, icon, xstyle }: Props = $props();
</script>

{#snippet leadIcon()}
  {#if icon}<LeadIcon name={icon} />{/if}
{/snippet}
{#snippet metaText()}{meta}{/snippet}
{#snippet trail()}
  {#if value}<span>{value}</span>{/if}
  <Icon name="next" size={16} xstyle={item.chevron} />
{/snippet}

<Item
  {title}
  {onclick}
  lead={icon ? leadIcon : undefined}
  meta={meta ? metaText : undefined}
  {trail}
  {xstyle}
/>

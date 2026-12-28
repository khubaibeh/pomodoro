<script lang="ts">
  import type { Snippet } from "svelte";
  import { common } from "../shared/common.styles.ts";
  import { attrs, empty } from "./feedback.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";

  type Props = {
    title: string;
    text: string;
    icon?: IconName | undefined;
    art?: Snippet | undefined;
    action?: Snippet | undefined;
  };

  let { title, text, icon = "info", art, action }: Props = $props();
</script>

<div {...attrs(empty.root)}>
  {#if art}
    <div {...attrs(empty.art)}>{@render art()}</div>
  {:else}
    <div {...attrs(empty.icon)}><Icon name={icon} size={24} /></div>
  {/if}
  <h3 {...attrs(common.heading, empty.title)}>{title}</h3>
  <p {...attrs(common.paragraph, empty.text)}>{text}</p>
  {#if action}<div {...attrs(empty.actions)}>{@render action()}</div>{/if}
</div>

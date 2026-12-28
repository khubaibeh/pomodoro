<script lang="ts">
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, emblem } from "./feedback.styles.ts";

  type Props = {
    icon: IconName;
    tone?: "accent" | "danger" | "success" | "ink" | undefined;
    xstyle?: XStyle | undefined;
  };

  let { icon, tone = "accent", xstyle }: Props = $props();
</script>

<span aria-hidden="true" {...attrs(emblem.root, emblem[tone], xstyle)}>
  <Icon name={icon} size={24} />
</span>

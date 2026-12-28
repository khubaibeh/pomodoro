<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";
  import { attrs, item } from "./list.styles.ts";

  type Props = { name: IconName; xstyle?: XStyle };

  let { name, xstyle }: Props = $props();
</script>

<span {...attrs(item.leadIcon, xstyle)}><Icon {name} size={16} /></span>

<script lang="ts">
  import { attrs, type XStyle } from "../shared/common.styles.ts";
  import { iconPaths, isFilledIcon, type IconName } from "./icons.ts";

  type Props = {
    name: IconName;
    size?: 10 | 12 | 14 | 16 | 18 | 20 | 24 | undefined;
    strokeWidth?: number | undefined;
    xstyle?: XStyle | undefined;
  };

  let { name, size = 18, strokeWidth = 1.8, xstyle }: Props = $props();
  const filled = $derived(isFilledIcon(name));
</script>

<svg
  {...attrs(xstyle)}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  aria-hidden="true"
  fill={filled ? "currentColor" : "none"}
  stroke={filled ? "none" : "currentColor"}
  stroke-width={filled ? undefined : strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  style:flex="none"
  style:display="block"
>
  <path d={iconPaths[name]} />
</svg>

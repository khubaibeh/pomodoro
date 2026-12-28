<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import {
    attrs,
    button,
    buttonIconSize,
    buttonVariant,
    type ButtonSize,
    type ButtonVariant,
  } from "./button.styles.ts";
  import { common, type XStyle } from "../shared/common.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";

  type Props = Omit<HTMLButtonAttributes, "class" | "style" | "children"> & {
    label: string;
    variant?: ButtonVariant | undefined;
    size?: ButtonSize | undefined;
    icon?: IconName | undefined;
    trail?: IconName | undefined;
    block?: boolean | undefined;
    xstyle?: XStyle | undefined;
  };

  let {
    label,
    variant = "default",
    size = "md",
    icon,
    trail,
    block = false,
    type = "button",
    xstyle,
    ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  {type}
  {...attrs(
    common.pressable,
    common.focusRing,
    button.base,
    button[size],
    buttonVariant[variant],
    block && button.block,
    xstyle,
  )}
>
  {#if icon}<Icon name={icon} size={buttonIconSize[size]} />{/if}
  <span>{label}</span>
  {#if trail}<Icon name={trail} size={buttonIconSize[size]} />{/if}
</button>

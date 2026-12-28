<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import {
    attrs,
    button,
    buttonSquare,
    buttonVariant,
    squareIconSize,
    type ButtonSize,
    type ButtonVariant,
  } from "./button.styles.ts";
  import { common, type XStyle } from "../shared/common.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";

  type Props = Omit<HTMLButtonAttributes, "class" | "style" | "children" | "title"> & {
    icon: IconName;
    label: string;
    variant?: ButtonVariant | undefined;
    size?: ButtonSize | undefined;
    xstyle?: XStyle | undefined;
  };

  let {
    icon,
    label,
    variant = "ghost",
    size = "md",
    type = "button",
    xstyle,
    ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  {type}
  title={label}
  aria-label={label}
  {...attrs(
    common.pressable,
    common.focusRing,
    button.base,
    button[size],
    buttonVariant[variant],
    button.square,
    buttonSquare[size],
    xstyle,
  )}
>
  <Icon name={icon} size={squareIconSize[size]} />
</button>

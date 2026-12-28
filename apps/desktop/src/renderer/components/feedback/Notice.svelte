<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, notice } from "./feedback.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";

  type Props = {
    text: string;
    icon?: IconName | undefined;
    tone?: "neutral" | "danger" | "success" | "accent" | undefined;
    xstyle?: XStyle | undefined;
  };

  let { text, icon = "info", tone = "neutral", xstyle }: Props = $props();
  const toned = $derived(tone !== "neutral");
</script>

<div
  role={tone === "danger" ? "alert" : undefined}
  {...attrs(
    notice.root,
    tone === "danger" && notice.danger,
    tone === "success" && notice.success,
    tone === "accent" && notice.accent,
    xstyle,
  )}
>
  <Icon name={icon} size={16} xstyle={toned ? notice.tonedIcon : notice.icon} />
  <span>{text}</span>
</div>

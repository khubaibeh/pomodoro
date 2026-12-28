<script lang="ts">
  import { attrs, check } from "./check.styles.ts";
  import Icon from "../icon/Icon.svelte";

  type Props = { on: boolean; size?: "md" | "sm" };

  let { on, size = "md" }: Props = $props();
</script>

<span aria-hidden="true" {...attrs(check.mark, size === "sm" && check.small, on && check.on)}>
  <Icon name="check" size={size === "sm" ? 10 : 12} strokeWidth={3} />
</span>

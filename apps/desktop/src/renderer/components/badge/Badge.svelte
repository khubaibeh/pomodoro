<script lang="ts">
  import { attrs, badge, badgeTone, type BadgeTone } from "./badge.styles.ts";

  type Props = { label: string; tone?: BadgeTone; dot?: boolean };

  let { label, tone = "neutral", dot = true }: Props = $props();
</script>

<span {...attrs(badge.base, badgeTone[tone])}>
  {#if dot}<span aria-hidden="true" {...attrs(badge.dot)}></span>{/if}{label}
</span>

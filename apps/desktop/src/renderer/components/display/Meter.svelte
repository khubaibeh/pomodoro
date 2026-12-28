<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, meter } from "./display.styles.ts";

  type Props = {
    percent: number;
    label: string;
    tone?: "accent" | "rest" | undefined;
    thin?: boolean | undefined;
    xstyle?: XStyle | undefined;
    fillStyle?: XStyle | undefined;
  };

  let { percent, label, tone = "accent", thin = false, xstyle, fillStyle }: Props = $props();
  const clamped = $derived(Math.max(0, Math.min(100, percent)));
</script>

<div
  role="meter"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={100}
  aria-valuenow={Math.round(clamped)}
  {...attrs(meter.track, thin && meter.thin, xstyle)}
>
  <i {...attrs(meter.fill, tone === "rest" && meter.rest, fillStyle)} style:width="{clamped}%"></i>
</div>

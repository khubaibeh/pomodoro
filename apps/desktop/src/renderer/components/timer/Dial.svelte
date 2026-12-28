<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import { clampFraction, majorTicks, minorTicks } from "./dial-geometry.ts";
  import { attrs, dial } from "./dial.styles.ts";

  type Props = {
    gone: number;
    time: string;
    label: string;
    tone?: "focus" | "rest" | undefined;
    state?: "idle" | "running" | "paused" | undefined;
    xstyle?: XStyle | undefined;
  };

  let { gone, time, label, tone = "focus", state = "idle", xstyle }: Props = $props();

  const spent = $derived(clampFraction(gone) * 100);
  const rest = $derived(tone === "rest");
  const paused = $derived(state === "paused");
</script>

<div role="timer" aria-label="{time} {label}" {...attrs(dial.root, xstyle)}>
  <svg viewBox="0 0 100 100" aria-hidden="true" {...attrs(dial.svg)}>
    {#each minorTicks as line, i (i)}
      <line {...line} stroke-width="0.68" {...attrs(dial.minor)} />
    {/each}
    {#each majorTicks as line, i (i)}
      <line {...line} stroke-width="1.03" {...attrs(dial.major)} />
    {/each}
    <g transform="rotate(-90 50 50)">
      <circle
        cx="50"
        cy="50"
        r="36.975"
        stroke-width="11.05"
        {...attrs(dial.track, rest && dial.restTrack, paused && dial.paused)}
      />
      <circle
        cx="50"
        cy="50"
        r="36.975"
        stroke-width="11.05"
        pathLength="100"
        stroke-dasharray={spent > 0 ? `${100 - spent} 100` : "none"}
        stroke-dashoffset={-spent}
        {...attrs(dial.fill, rest && dial.restFill, paused && dial.paused)}
      />
      <circle cx="50" cy="50" r="42.33" stroke-width="0.33" {...attrs(dial.hairline)} />
    </g>
  </svg>
  <div>
    <time {...attrs(dial.time, paused && dial.timePaused)}>{time}</time>
    <span {...attrs(dial.label)}>{label}</span>
  </div>
</div>

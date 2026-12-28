<script lang="ts">
  import { clampFraction } from "./dial-geometry.ts";
  import { attrs, ring } from "./dial.styles.ts";

  type Props = { remaining: number; tone?: "focus" | "rest"; size?: number };

  let { remaining, tone = "focus", size = 28 }: Props = $props();
  const left = $derived(clampFraction(remaining) * 100);
</script>

<svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" {...attrs(ring.root)}>
  <g transform="rotate(-90 14 14)">
    <circle
      cx="14"
      cy="14"
      r="11.48"
      stroke-width="5.04"
      {...attrs(ring.track, tone === "rest" && ring.restTrack)}
    />
    <circle
      cx="14"
      cy="14"
      r="11.48"
      stroke-width="5.04"
      pathLength="100"
      stroke-dasharray="{left} 100"
      {...attrs(ring.fill, tone === "rest" && ring.restFill)}
    />
  </g>
</svg>

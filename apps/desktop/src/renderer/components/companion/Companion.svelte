<script lang="ts">
  import { untrack } from "svelte";
  import type { Pet } from "@pomodoro/core/model";
  import type { XStyle } from "../shared/common.styles.ts";
  import type { Pose } from "./characters.ts";
  import { attrs, companion } from "./companion.styles.ts";
  import { animate, makeCompanionPlayer, type CompanionPlayer } from "./player.ts";
  import { forkUntilCleanup } from "../shared/fiber.ts";
  import { reducedMotion } from "../shared/motion.ts";

  type Props = { pet: Pet; pose: Pose; size: number; alt?: "pose" | "none"; xstyle?: XStyle };

  let { pet, pose, size, alt = "pose", xstyle }: Props = $props();

  let host = $state<HTMLSpanElement>();
  let player = $state.raw<CompanionPlayer>();

  $effect(() => {
    if (!host) return;
    player = makeCompanionPlayer(
      host,
      pet,
      untrack(() => pose),
    );
  });

  $effect(() => {
    const active = player;
    if (!active) return;
    const instant = reducedMotion();
    active.to(pose, instant);
    if (instant || !active.moving) return;
    return forkUntilCleanup(animate(active));
  });
</script>

<span
  bind:this={host}
  aria-hidden={alt === "none" ? "true" : undefined}
  style:width="{size}px"
  {...attrs(companion.host, xstyle)}
></span>

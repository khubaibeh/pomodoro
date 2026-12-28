<script lang="ts">
  import type { SessionStatus } from "@pomodoro/core/model";
  import type { BadgeTone } from "./badge.styles.ts";
  import Badge from "./Badge.svelte";

  type Props = { status: SessionStatus };

  let { status }: Props = $props();

  const tones = {
    Completed: "success",
    "Ended early": "warning",
    Manual: "info",
    Skipped: "neutral",
  } as const satisfies Record<SessionStatus, BadgeTone>;
</script>

<Badge label={status} tone={tones[status]} />

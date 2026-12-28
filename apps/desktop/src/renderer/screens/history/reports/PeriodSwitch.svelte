<script lang="ts">
  import type { Period } from "@pomodoro/core/history";
  import { common } from "../../../components/shared/common.styles.ts";
  import { logView } from "../selection.svelte.ts";
  import { attrs, segmented } from "./reports.styles.ts";

  const periods: ReadonlyArray<Period> = ["Day", "Week", "Month"];
</script>

<div role="group" aria-label="Period" {...attrs(segmented.root)}>
  {#each periods as period (period)}
    {const on = $derived(logView.period === period)}
    <button
      type="button"
      aria-pressed={on}
      onclick={() => logView.choosePeriod(period)}
      {...attrs(common.pressable, common.focusRing, segmented.option, on && segmented.on)}
    >
      {period}
    </button>
  {/each}
</div>

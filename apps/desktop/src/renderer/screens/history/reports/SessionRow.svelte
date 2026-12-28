<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import type { SessionRecord } from "@pomodoro/core/model";
  import StatusBadge from "../../../components/badge/StatusBadge.svelte";
  import Item from "../../../components/list/Item.svelte";
  import StarsRead from "../../../components/rating/StarsRead.svelte";
  import { toStarValue } from "../../../components/rating/rating.ts";
  import { span, taskName } from "../format.ts";
  import { logView } from "../selection.svelte.ts";
  import { attrs, report } from "./reports.styles.ts";

  type Props = { row: SessionRecord };

  let { row }: Props = $props();
</script>

<Item title={taskName(row)} onclick={() => logView.open(row)}>
  {#snippet meta()}
    <span>{span(row)}</span>
    <StatusBadge status={row.status} />
  {/snippet}
  {#snippet trail()}
    <span {...attrs(report.trail)}>
      <b {...attrs(report.total)}>{formatDuration(row.ms)}</b>
      {#if row.stars > 0}<StarsRead value={toStarValue(row.stars)} />{/if}
    </span>
  {/snippet}
</Item>

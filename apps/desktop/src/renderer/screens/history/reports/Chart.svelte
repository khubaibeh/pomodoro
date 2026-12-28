<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import type { DayTotal } from "@pomodoro/core/history";
  import { minute } from "@pomodoro/core/model";
  import { common } from "../../../components/shared/common.styles.ts";
  import { attrs, chart } from "./reports.styles.ts";

  type Props = { days: ReadonlyArray<DayTotal> };

  let { days }: Props = $props();

  const halfHour = 30 * minute;

  const wide = $derived(days.length > 7);
  const peak = $derived(Math.max(60 * minute, ...days.map((day) => day.ms)));
  const step = $derived(Math.ceil(peak / 3 / halfHour) * halfHour);
  const axis = $derived(
    [3, 2, 1, 0].map((k) => (k === 0 ? "0" : formatDuration(step * k).replace(" 0m", ""))),
  );

  const label = (day: DayTotal, index: number): string =>
    wide
      ? index % 5 === 4 || index === days.length - 1
        ? String(new Date(day.day).getDate())
        : ""
      : new Date(day.day).toLocaleDateString("en", { weekday: "short" });

  const spokenDay = (day: DayTotal): string =>
    `${new Date(day.day).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })}: ${day.ms > 0 ? formatDuration(day.ms) : "no focus"}`;

  const height = (ms: number): string =>
    ms > 0 ? `${Math.max(3, (ms / (step * 3)) * 100)}%` : "0";
</script>

<div {...attrs(chart.root)}>
  <div aria-hidden="true" {...attrs(chart.axis)}>
    {#each axis as mark, index (index)}<span>{mark}</span>{/each}
  </div>
  <div
    role="list"
    aria-label="Focus time per day"
    {...attrs(chart.plot, wide ? chart.month : chart.week)}
  >
    {#each days as day, index (day.day)}
      {const today = $derived(index === days.length - 1)}
      <div role="listitem" {...attrs(chart.bar)}>
        <span {...attrs(common.srOnly)}>{spokenDay(day)}</span>
        {#if day.ms > 0 && !wide}
          <b aria-hidden="true" {...attrs(chart.value)}>{formatDuration(day.ms)}</b>
        {/if}
        <i
          aria-hidden="true"
          style:height={height(day.ms)}
          {...attrs(chart.fill, today && chart.fillToday)}
        ></i>
        <em aria-hidden="true" {...attrs(chart.label, today && chart.labelToday)}>
          {label(day, index)}
        </em>
      </div>
    {/each}
  </div>
</div>

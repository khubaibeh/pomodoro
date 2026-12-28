<script lang="ts">
  import { clockTime, startOfDay } from "@pomodoro/core/history";
  import type { SessionRecord, SessionStatus } from "@pomodoro/core/model";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { attrs, timeline } from "./log.styles.ts";

  type Span = { readonly start: number; readonly end: number };

  type Props = {
    items: ReadonlyArray<SessionRecord>;
    day: number;
    live?: Span | undefined;
  };

  let { items, day, live }: Props = $props();

  const hour = 60 * 60 * 1000;

  const spans = $derived<ReadonlyArray<Span>>([...items, ...(live ? [live] : [])]);
  const from = $derived(Math.min(8, ...spans.map((span) => new Date(span.start).getHours())));
  const to = $derived(Math.max(20, ...spans.map((span) => new Date(span.end).getHours() + 1)));
  const base = $derived(startOfDay(app.today, day) + from * hour);
  const width = $derived((to - from) * hour);
  const marks = $derived(
    Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, index) => from + index * 2),
  );

  const place = (span: Span): string =>
    `left:${((span.start - base) / width) * 100}%;width:${((span.end - span.start) / width) * 100}%`;

  const spoken = $derived(
    spans.length === 0
      ? "Timeline: no sessions"
      : `Timeline: ${spans.length} ${spans.length === 1 ? "session" : "sessions"} between ${clockTime(Math.min(...spans.map((span) => span.start)))} and ${live ? "now" : clockTime(Math.max(...spans.map((span) => span.end)))}`,
  );

  const tone = (status: SessionStatus) =>
    status === "Manual" ? timeline.manual : status === "Ended early" ? timeline.early : undefined;
</script>

<div {...attrs(timeline.root)}>
  <p {...attrs(common.srOnly)}>{spoken}</p>
  <div aria-hidden="true" {...attrs(timeline.track)}>
    {#each items as row (row.id)}
      <i
        title="{clockTime(row.start)} – {clockTime(row.end)}"
        style={place(row)}
        {...attrs(timeline.block, tone(row.status))}
      ></i>
    {/each}
    {#if live}
      <i style={place(live)} {...attrs(timeline.block, timeline.live)}></i>
    {/if}
  </div>
  <div aria-hidden="true" {...attrs(timeline.axis)}>
    {#each marks as mark (mark)}
      <span>{String(mark).padStart(2, "0")}:00</span>
    {/each}
  </div>
</div>

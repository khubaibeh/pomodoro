<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import { clockTime, startOfDay, sumMs } from "@pomodoro/core/history";
  import Badge from "../../../components/badge/Badge.svelte";
  import StatusBadge from "../../../components/badge/StatusBadge.svelte";
  import Tag from "../../../components/badge/Tag.svelte";
  import Button from "../../../components/button/Button.svelte";
  import IconButton from "../../../components/button/IconButton.svelte";
  import EmptyState from "../../../components/feedback/EmptyState.svelte";
  import Card from "../../../components/layout/Card.svelte";
  import { table as rows } from "../../../components/list/list.styles.ts";
  import Inspector from "../../../components/layout/Inspector.svelte";
  import Page from "../../../components/layout/Page.svelte";
  import StarsRead from "../../../components/rating/StarsRead.svelte";
  import { toStarValue } from "../../../components/rating/rating.ts";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { router } from "../../shell/router.svelte.ts";
  import { longDate } from "../../shell/view.ts";
  import { dayTitle, span, taskName } from "../format.ts";
  import { logView } from "../selection.svelte.ts";
  import DaySummary from "./DaySummary.svelte";
  import { attrs, head, table } from "./log.styles.ts";
  import SessionDetails from "./SessionDetails.svelte";
  import TimeForm from "./TimeForm.svelte";
  import Timeline from "./Timeline.svelte";

  const items = $derived(app.sessionsOn(logView.day));
  const live = $derived(
    app.liveSince !== undefined && logView.day === 0
      ? { start: app.liveSince, end: app.now }
      : undefined,
  );
  const formOpen = $derived(router.route === "add-time");
  const editing = $derived(formOpen && logView.editing);
  const spoken = $derived(
    `${dayTitle(app.today, logView.day)}: ${items.length} ${items.length === 1 ? "session" : "sessions"}, ${formatDuration(sumMs(items))} tracked`,
  );
</script>

<Page>
  <div {...attrs(head.row)}>
    <div {...attrs(head.days)}>
      <IconButton
        icon="prev"
        label="Previous day"
        variant="outline"
        size="sm"
        onclick={logView.previousDay}
      />
      <h1 {...attrs(common.heading, head.title)}>{dayTitle(app.today, logView.day)}</h1>
      <IconButton
        icon="next"
        label="Next day"
        variant="outline"
        size="sm"
        disabled={logView.day === 0}
        onclick={logView.nextDay}
      />
    </div>
    <Button label="Add time" variant="primary" icon="add" onclick={logView.add} />
  </div>
  <p aria-live="polite" {...attrs(common.srOnly)}>{spoken}</p>
  {#if items.length > 0 || live}
    <Timeline {items} day={logView.day} {live} />
    <div role="table" aria-label="Sessions" {...attrs(rows.root)}>
      <div role="row" {...attrs(rows.grid, table.columns, rows.thead)}>
        <span role="columnheader">Task</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Rating</span>
        <span role="columnheader" {...attrs(rows.end)}>Total</span>
      </div>
      {#if live}
        <div role="row" {...attrs(rows.grid, table.columns, rows.row, table.ring, table.live)}>
          <span role="cell" {...attrs(table.body)}>
            <button
              type="button"
              data-open
              onclick={() => router.go("timer")}
              {...attrs(common.pressable, rows.title, table.open)}
            >
              {app.task?.name ?? "Untitled session"}
            </button>
            <span {...attrs(table.meta)}>
              {#if app.task}<Tag project={app.task.project} />{/if}
              <span>{clockTime(live.start)} – now</span>
            </span>
          </span>
          <span role="cell"><Badge label="In progress" tone="accent" /></span>
          <span role="cell"></span>
          <b role="cell" {...attrs(rows.end, table.total)}><time>{app.clock}</time></b>
        </div>
      {/if}
      {#each items as row (row.id)}
        {const task = $derived(app.taskById(row.taskId))}
        {const current = $derived(logView.isPicked(row))}
        <div
          role="row"
          aria-current={current ? "true" : undefined}
          {...attrs(rows.grid, table.columns, rows.row, table.ring, current && rows.current)}
        >
          <span role="cell" {...attrs(table.body)}>
            <button
              type="button"
              data-open
              aria-current={current ? "true" : undefined}
              onclick={() => logView.open(row)}
              {...attrs(common.pressable, rows.title, table.open)}
            >
              {taskName(row)}
            </button>
            <span {...attrs(table.meta)}>
              {#if task}<Tag project={task.project} />{/if}
              <span>{span(row)}</span>
            </span>
          </span>
          <span role="cell"><StatusBadge status={row.status} /></span>
          <span role="cell"><StarsRead value={toStarValue(row.stars)} /></span>
          <b role="cell" {...attrs(rows.end, table.total)}>{formatDuration(row.ms)}</b>
        </div>
      {/each}
    </div>
  {:else}
    <Card tone="sunken" xstyle={table.empty}>
      <EmptyState
        icon="history"
        title="No time on this day"
        text="Sessions you finish show up here. Forgot to start the timer? Add the time by hand."
      >
        {#snippet action()}
          <Button label="Add time" variant="outline" icon="add" onclick={logView.add} />
        {/snippet}
      </EmptyState>
    </Card>
  {/if}
</Page>
{#if router.route === "details"}
  <Inspector
    label="Session details"
    overline={logView.session ? longDate(logView.session.start) : undefined}
    title={logView.session ? taskName(logView.session) : undefined}
  >
    {#if logView.session}
      {#key logView.session.id}<SessionDetails session={logView.session} />{/key}
    {:else}
      <EmptyState icon="history" title="No session selected" text="Pick a session from the log." />
    {/if}
  </Inspector>
{:else if formOpen}
  <Inspector
    label={editing ? "Edit time" : "Add time"}
    title={editing ? "Edit time" : "Add time"}
    caption={
      editing ? "Change when this session happened." : "Log work you did away from the timer."
    }
    spacing="form"
  >
    {#key `${editing}:${logView.session?.id}`}
      <TimeForm session={editing ? logView.session : undefined} day={logView.day} />
    {/key}
  </Inspector>
{:else}
  <Inspector
    label="Day summary"
    title={dayTitle(app.today, logView.day)}
    caption={longDate(startOfDay(app.today, logView.day))}
  >
    <DaySummary {items} day={logView.day} />
  </Inspector>
{/if}

<script lang="ts">
  import { formatDuration, formatRating } from "@pomodoro/core/format";
  import { periodDays } from "@pomodoro/core/history";
  import Tag from "../../../components/badge/Tag.svelte";
  import { tag } from "../../../components/badge/badge.styles.ts";
  import { projectColor } from "../../../components/badge/project-color.ts";
  import Button from "../../../components/button/Button.svelte";
  import Meter from "../../../components/display/Meter.svelte";
  import Stat from "../../../components/display/Stat.svelte";
  import Stats from "../../../components/display/Stats.svelte";
  import Card from "../../../components/layout/Card.svelte";
  import Inspector from "../../../components/layout/Inspector.svelte";
  import Page from "../../../components/layout/Page.svelte";
  import Section from "../../../components/layout/Section.svelte";
  import List from "../../../components/list/List.svelte";
  import { starPath } from "../../../components/rating/rating.ts";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import CsvStatus from "../../settings/CsvStatus.svelte";
  import { router } from "../../shell/router.svelte.ts";
  import Timeline from "../log/Timeline.svelte";
  import { logView } from "../selection.svelte.ts";
  import Chart from "./Chart.svelte";
  import PeriodSwitch from "./PeriodSwitch.svelte";
  import { attrs, report } from "./reports.styles.ts";
  import SessionRow from "./SessionRow.svelte";

  const days = $derived(app.dayTotals(periodDays[logView.period]));
  const rows = $derived(days.flatMap((day) => day.sessions));
  const stats = $derived(app.periodStats(logView.period));
  const projects = $derived(app.projectTotals(logView.period));
  const whole = $derived(Math.max(1, stats.focusMs));
  const single = $derived(days.length === 1);
  const label = $derived(single ? "Today" : `Last ${days.length} days`);
  const recent = $derived(rows.toSorted((left, right) => right.start - left.start).slice(0, 2));
  const counts = $derived(
    [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: rows.filter((row) => row.stars === stars).length,
    })),
  );
  const most = $derived(Math.max(1, ...counts.map((entry) => entry.count)));
  const spoken = $derived(
    `${label}: ${formatDuration(stats.focusMs)} of focus, ${stats.completed} ${stats.completed === 1 ? "session" : "sessions"} done`,
  );
</script>

<Page title="Reports" sub={label}>
  {#snippet actions()}
    <PeriodSwitch />
    <Button label="Export" variant="outline" icon="download" onclick={app.exportCsv} />
  {/snippet}
  <p aria-live="polite" {...attrs(common.srOnly)}>{spoken}</p>
  <Card>
    <Stats>
      <Stat value={formatDuration(stats.focusMs)} label="Focus time" size="hero" />
      <Stat value={String(stats.completed)} label="Sessions done" />
      <Stat
        value={formatRating(stats.averageRating)}
        unit={stats.averageRating === undefined ? undefined : "/ 5"}
        label="Avg rating"
      />
      <Stat
        value={formatDuration(single ? stats.averageSessionMs : stats.bestDayMs)}
        label={single ? "Avg session" : "Best day"}
      />
    </Stats>
    {#if single}
      <div {...attrs(report.timeline)}><Timeline items={rows} day={0} /></div>
    {:else}
      <Chart {days} />
    {/if}
  </Card>
  <Section title="Recent sessions">
    {#snippet action()}
      <Button label="Time log" variant="link" trail="next" onclick={() => router.go("log")} />
    {/snippet}
    {#if recent.length > 0}
      <List>
        {#each recent as row (row.id)}<SessionRow {row} />{/each}
      </List>
    {:else}
      <p {...attrs(report.empty)}>No sessions in this period.</p>
    {/if}
  </Section>
  <CsvStatus />
</Page>
<Inspector label="By project" title="By project" caption={label} spacing="tight">
  <div>
    {#each projects as project (project.project)}
      <div {...attrs(report.project)}>
        <Tag project={project.project} />
        <b {...attrs(report.projectTotal)}>{formatDuration(project.ms)}</b>
        <Meter
          percent={(project.ms * 100) / whole}
          label="{project.project} share"
          xstyle={report.projectMeter}
          fillStyle={tag[projectColor(project.project)]}
        />
      </div>
    {/each}
  </div>
  <Button
    label="All sessions by project"
    variant="link"
    trail="next"
    onclick={() => router.go("projects")}
  />
  <Section title="Ratings" space="sm">
    <div>
      {#each counts as entry (entry.stars)}
        <div {...attrs(report.distRow)}>
          <span aria-hidden="true" {...attrs(report.distLabel)}>
            {entry.stars}
            <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
              <path d={starPath} {...attrs(report.distStar)} />
            </svg>
          </span>
          <Meter
            percent={(entry.count / most) * 100}
            label="{entry.count} {entry.count === 1
              ? 'session'
              : 'sessions'} rated {entry.stars} {entry.stars === 1 ? 'star' : 'stars'}"
            xstyle={report.distMeter}
          />
          <b aria-hidden="true" {...attrs(report.distCount)}>{entry.count}</b>
        </div>
      {/each}
    </div>
  </Section>
</Inspector>

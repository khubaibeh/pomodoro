<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import { periodDays } from "@pomodoro/core/history";
  import Tag from "../../../components/badge/Tag.svelte";
  import Page from "../../../components/layout/Page.svelte";
  import Section from "../../../components/layout/Section.svelte";
  import List from "../../../components/list/List.svelte";
  import { section } from "../../../components/list/list.styles.ts";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { logView } from "../selection.svelte.ts";
  import PeriodSwitch from "./PeriodSwitch.svelte";
  import { attrs, report } from "./reports.styles.ts";
  import SessionRow from "./SessionRow.svelte";

  const projects = $derived(app.projectTotals(logView.period));
  const total = $derived(projects.reduce((sum, project) => sum + project.ms, 0));
  const days = $derived(periodDays[logView.period]);
  const sub = $derived(
    `${days === 1 ? "Today" : `Last ${days} days`} · ${formatDuration(total)} in total`,
  );
</script>

<Page title="Projects" {sub} width="narrow">
  {#snippet actions()}<PeriodSwitch />{/snippet}
  <p aria-live="polite" {...attrs(common.srOnly)}>{sub}</p>
  {#each projects as project (project.project)}
    <Section>
      <div {...attrs(section.head)}>
        <h3 {...attrs(common.heading, section.title)}><Tag project={project.project} /></h3>
        <b>{formatDuration(project.ms)}</b>
      </div>
      {#if project.sessions.length > 0}
        <List>
          {#each project.sessions as row (row.id)}<SessionRow {row} />{/each}
        </List>
      {:else}
        <p {...attrs(report.empty)}>No sessions.</p>
      {/if}
    </Section>
  {/each}
</Page>

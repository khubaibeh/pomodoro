<script lang="ts">
  import { onDestroy } from "svelte";
  import { formatDuration } from "@pomodoro/core/format";
  import Tag from "../../components/badge/Tag.svelte";
  import Button from "../../components/button/Button.svelte";
  import IconButton from "../../components/button/IconButton.svelte";
  import Companion from "../../components/companion/Companion.svelte";
  import Meter from "../../components/display/Meter.svelte";
  import EmptyState from "../../components/feedback/EmptyState.svelte";
  import Inspector from "../../components/layout/Inspector.svelte";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import { hoverMarker, table as rows } from "../../components/list/list.styles.ts";
  import { common } from "../../components/shared/common.styles.ts";
  import CheckButton from "../../components/toggle/CheckButton.svelte";
  import StepToggle from "../../components/toggle/StepToggle.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { focusStart } from "../session/focus-start.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import { longDate } from "../shell/view.ts";
  import NewTaskForm from "./NewTaskForm.svelte";
  import { attrs, steps, today } from "./planning.styles.ts";
  import { taskView } from "./selection.svelte.ts";
  import TaskDetails from "./TaskDetails.svelte";

  onDestroy(taskView.reset);

  const done = $derived(app.tasks.filter((task) => task.done).length);
  const total = $derived(app.tasks.length);
  const adding = $derived(router.route === "new-task");
  const selected = $derived(adding ? undefined : taskView.task);
  const sub = $derived(
    total > 0 ? `${longDate(app.today)} · ${done} of ${total} done` : longDate(app.today),
  );

  const focus = (id: (typeof app.tasks)[number]["id"]): void => {
    focusStart.start(id, () => router.go("timer"));
  };
</script>

<Page title="Today" {sub}>
  {#snippet actions()}
    <Button label="Add task" variant="primary" icon="add" onclick={() => router.go("new-task")} />
  {/snippet}
  {#if total === 0}
    <EmptyState
      title="Nothing planned yet"
      text="Add what you want to get done today. Break big tasks into small steps."
    >
      {#snippet art()}
        <Companion pet={app.settings.pet} pose={app.pose} size={120} />
      {/snippet}
      {#snippet action()}
        <Button
          label="Add a task"
          variant="primary"
          icon="add"
          onclick={() => router.go("new-task")}
        />
      {/snippet}
    </EmptyState>
  {:else}
    <Meter percent={(done / total) * 100} tone="rest" label="Tasks done" xstyle={today.meter} />
    {#if done === total}
      <div {...attrs(today.banner)}>
        <Companion
          pet={app.settings.pet}
          pose={app.poseIn("celebrate")}
          size={80}
          xstyle={today.bannerArt}
        />
        <div>
          <h3 {...attrs(common.heading, today.bannerTitle)}>Everything is done</h3>
          <p {...attrs(common.paragraph, today.bannerText)}>
            You finished every task for today. Take the rest of the day off, or plan tomorrow.
          </p>
        </div>
        <Button
          label="Add another task"
          variant="outline"
          size="sm"
          icon="add"
          xstyle={today.bannerAction}
          onclick={() => router.go("new-task")}
        />
      </div>
    {/if}
    <div role="table" aria-label="Tasks" {...attrs(rows.root)}>
      <div role="row" {...attrs(rows.grid, today.columns, rows.thead)}>
        <span role="columnheader"><span {...attrs(common.srOnly)}>Done</span></span>
        <span role="columnheader">Task</span>
        <span role="columnheader">Project</span>
        <span role="columnheader">Due</span>
        <span role="columnheader" {...attrs(rows.end)}>Focus</span>
        <span role="columnheader"><span {...attrs(common.srOnly)}>Start</span></span>
      </div>
      {#each app.tasks as task (task.id)}
        {const current = $derived(selected?.id === task.id)}
        {const spent = $derived(app.taskMs(task.id))}
        {const stepsDone = $derived(task.steps.filter((step) => step.done).length)}
        <div
          role="row"
          aria-current={current ? "true" : undefined}
          {...attrs(
            hoverMarker,
            rows.grid,
            today.columns,
            rows.row,
            today.ring,
            current && rows.current,
          )}
        >
          <span role="cell">
            <CheckButton
              on={task.done}
              label={task.done ? `Reopen ${task.name}` : `Complete ${task.name}`}
              onchange={() => app.toggleTask(task.id)}
            />
          </span>
          <span role="cell" {...attrs(today.openCell)}>
            <button
              type="button"
              data-open
              aria-current={current ? "true" : undefined}
              onclick={() => taskView.open(task.id)}
              {...attrs(common.pressable, today.open)}
            >
              <span {...attrs(rows.title, task.done && rows.titleDone)}>{task.name}</span>
              {#if task.steps.length > 0}
                <span {...attrs(common.caption)}>{stepsDone} of {task.steps.length} steps</span>
              {/if}
            </button>
          </span>
          <span role="cell"><Tag project={task.project} /></span>
          <span role="cell">{task.due}</span>
          <span role="cell" {...attrs(rows.end)}>{spent > 0 ? formatDuration(spent) : "–"}</span>
          <span role="cell" {...attrs(rows.end)}>
            {#if !task.done}
              <span {...attrs(today.action, current && today.actionShown)}>
                <IconButton
                  icon="play"
                  label={`Focus on ${task.name}`}
                  size="sm"
                  disabled={app.isActive}
                  onclick={() => focus(task.id)}
                />
              </span>
            {/if}
          </span>
        </div>
      {/each}
    </div>
    <Section title="Habits">
      {#snippet action()}
        <Button label="Manage" variant="link" trail="next" onclick={() => router.go("habits")} />
      {/snippet}
      <div {...attrs(steps.list)}>
        {#each app.habits as habit (habit.id)}
          {const on = $derived(app.habitWeek(habit)[6] ?? false)}
          <StepToggle label={habit.name} done={on} ontoggle={() => app.toggleHabit(habit.id)} />
        {/each}
      </div>
    </Section>
  {/if}
</Page>
<Inspector
  label={adding ? "New task" : "Task details"}
  overline={adding || selected === undefined ? undefined : selected.done ? "Done" : "Task"}
  title={adding ? "New task" : selected?.name}
  caption={
    adding
      ? "It joins today’s list and becomes the current task if no session is running."
      : undefined
  }
  spacing={adding ? "form" : "base"}
>
  {#if adding}
    <NewTaskForm />
  {:else}
    <TaskDetails task={selected} />
  {/if}
</Inspector>

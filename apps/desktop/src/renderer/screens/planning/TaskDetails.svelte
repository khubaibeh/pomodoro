<script lang="ts">
  import { formatDuration, formatRating } from "@pomodoro/core/format";
  import { averageRating, counted, sumMs } from "@pomodoro/core/history";
  import type { Task } from "@pomodoro/core/model";
  import { Result } from "effect";
  import Tag from "../../components/badge/Tag.svelte";
  import Button from "../../components/button/Button.svelte";
  import MetaLine from "../../components/display/MetaLine.svelte";
  import Stat from "../../components/display/Stat.svelte";
  import Stats from "../../components/display/Stats.svelte";
  import EmptyState from "../../components/feedback/EmptyState.svelte";
  import SectionHead from "../../components/list/SectionHead.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import StepToggle from "../../components/toggle/StepToggle.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { focusStart } from "../session/focus-start.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import NameDialog from "./NameDialog.svelte";
  import { attrs, side, steps } from "./planning.styles.ts";

  type Props = { task: Task | undefined };

  let { task }: Props = $props();

  let adding = $state(false);

  const rows = $derived(counted(app.log).filter((row) => row.taskId === task?.id));
  const average = $derived(averageRating(rows));
  const stepsDone = $derived(task?.steps.filter((step) => step.done).length ?? 0);
  const working = $derived(app.isActive && app.task?.id === task?.id);

  const focus = (id: Task["id"]): void => {
    focusStart.start(id, () => router.go("timer"));
  };

  const saveStep = (id: Task["id"], text: string): string | undefined => {
    const result = app.addStep(id, text);
    return Result.isFailure(result) ? result.failure.message : undefined;
  };
</script>

{#if task}
  {#snippet project()}<Tag project={task.project} />{/snippet}
  {#snippet due()}<span>Due today at {task.due}</span>{/snippet}
  <MetaLine parts={[project, due]} />
  <Stats xstyle={side.stats}>
    <Stat value={formatDuration(sumMs(rows))} label="Focus time" />
    <Stat value={String(rows.length)} label="Sessions" />
    <Stat value={formatRating(average)} label="Avg rating" />
  </Stats>
  <SectionHead title="Steps">
    {#snippet action()}
      <span {...attrs(common.caption)}>{stepsDone} of {task.steps.length}</span>
    {/snippet}
  </SectionHead>
  {#if task.steps.length > 0}
    <div {...attrs(steps.list)}>
      {#each task.steps as step (step.id)}
        <StepToggle
          label={step.text}
          done={step.done}
          ontoggle={() => app.toggleStep(task.id, step.id)}
        />
      {/each}
    </div>
  {:else}
    <p {...attrs(steps.empty)}>No steps yet.</p>
  {/if}
  <Button
    label="Add step"
    variant="ghost"
    size="sm"
    icon="add"
    xstyle={steps.add}
    onclick={() => (adding = true)}
  />
  <div {...attrs(side.actions)}>
    {#if working}
      <Button
        label="Back to timer"
        variant="primary"
        icon="timer"
        block
        onclick={() => router.go("timer")}
      />
    {:else if !task.done}
      <Button
        label="Focus on this task"
        variant="primary"
        icon="play"
        block
        disabled={app.isActive}
        onclick={() => focus(task.id)}
      />
    {/if}
    <Button
      label={task.done ? "Reopen task" : "Mark as done"}
      variant="outline"
      icon={task.done ? undefined : "check"}
      block
      onclick={() => app.toggleTask(task.id)}
    />
  </div>
  <NameDialog
    open={adding}
    title="Add a step"
    placeholder="The next small action"
    onclose={() => (adding = false)}
    save={(text) => saveStep(task.id, text)}
  />
{:else}
  <EmptyState
    icon="tasks"
    title="No task selected"
    text="Choose a task from the list to see its steps and focus time."
  />
{/if}

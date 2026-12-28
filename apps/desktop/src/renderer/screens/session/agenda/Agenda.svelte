<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import Button from "../../../components/button/Button.svelte";
  import StepToggle from "../../../components/toggle/StepToggle.svelte";
  import { common } from "../../../components/shared/common.styles.ts";
  import EmptyState from "../../../components/feedback/EmptyState.svelte";
  import Icon from "../../../components/icon/Icon.svelte";
  import IconButton from "../../../components/button/IconButton.svelte";
  import List from "../../../components/list/List.svelte";
  import { item } from "../../../components/list/list.styles.ts";
  import SectionHead from "../../../components/list/SectionHead.svelte";
  import Stat from "../../../components/display/Stat.svelte";
  import Stats from "../../../components/display/Stats.svelte";
  import Tag from "../../../components/badge/Tag.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { taskView } from "../../planning/selection.svelte.ts";
  import { router } from "../../shell/router.svelte.ts";
  import Inspector from "../../../components/layout/Inspector.svelte";
  import { longDate } from "../../shell/view.ts";
  import TaskRow from "./TaskRow.svelte";
  import { agenda, attrs } from "./agenda.styles.ts";

  const current = $derived(app.task);
  const queue = $derived(
    app.tasks.filter((task) => task.id !== current?.id && !task.done).slice(0, 4),
  );
  const done = $derived(app.tasks.filter((task) => task.done).length);
  const sessions = $derived(app.sessionsOn(0).filter((row) => row.status === "Completed").length);
</script>

<Inspector label="Today">
  <div {...attrs(agenda.head)}>
    <SectionHead title="Today" sub={longDate(app.today)} size="lg">
      {#snippet action()}
        <IconButton
          icon="add"
          label="Add task"
          variant="outline"
          size="sm"
          onclick={() => router.go("new-task")}
        />
      {/snippet}
    </SectionHead>
  </div>
  {#if app.tasks.length === 0}
    <EmptyState
      icon="tasks"
      title="No tasks yet"
      text="Plan a few things for today. You can still start a session without one."
    >
      {#snippet action()}
        <Button
          label="Add a task"
          variant="outline"
          size="sm"
          icon="add"
          onclick={() => router.go("new-task")}
        />
      {/snippet}
    </EmptyState>
  {:else}
    <Stats xstyle={agenda.stats}>
      <Stat value={formatDuration(app.todayMs)} label="Focused" size="compact" />
      <Stat value={String(sessions)} label="Sessions" size="compact" />
      <Stat value="{done}/{app.tasks.length}" label="Tasks" size="compact" />
    </Stats>
    {#if current}
      <div {...attrs(agenda.current, app.isBreak && agenda.currentRest)}>
        <div {...attrs(common.overline)}>
          {app.isActive && !app.isBreak ? "Working on" : "Current task"}
        </div>
        <button
          type="button"
          onclick={() => taskView.open(current.id)}
          {...attrs(common.pressable, common.focusRing, agenda.currentHead)}
        >
          <span {...attrs(item.body)}>
            <span {...attrs(item.title, agenda.currentTitle)}>{current.name}</span>
            <span {...attrs(item.meta)}>
              <Tag project={current.project} /><span {...attrs(item.dot)}>·</span>Due {current.due}
            </span>
          </span>
          <Icon name="next" size={16} xstyle={agenda.currentIcon} />
        </button>
        {#if current.steps.length > 0}
          <div {...attrs(agenda.steps)}>
            {#each current.steps as step (step.id)}
              <StepToggle
                label={step.text}
                done={step.done}
                ontoggle={() => app.toggleStep(current.id, step.id)}
              />
            {/each}
          </div>
        {/if}
      </div>
    {/if}
    <div {...attrs(agenda.section)}>
      <SectionHead title="Up next">
        {#snippet action()}
          <Button
            label="All tasks"
            variant="link"
            trail="next"
            onclick={() => router.go("today")}
          />
        {/snippet}
      </SectionHead>
      <List>
        {#each queue as task (task.id)}
          <TaskRow
            {task}
            onopen={() => (app.isActive ? taskView.open(task.id) : app.chooseTask(task.id))}
          />
        {/each}
      </List>
      {#if queue.length === 0}
        <p {...attrs(agenda.emptyCaption)}>Nothing else planned today.</p>
      {/if}
    </div>
  {/if}
</Inspector>

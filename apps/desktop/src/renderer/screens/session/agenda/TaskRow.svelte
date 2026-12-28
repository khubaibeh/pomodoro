<script lang="ts">
  import type { Task } from "@pomodoro/core/model";
  import CheckButton from "../../../components/toggle/CheckButton.svelte";
  import { common } from "../../../components/shared/common.styles.ts";
  import { attrs, item } from "../../../components/list/list.styles.ts";
  import Tag from "../../../components/badge/Tag.svelte";
  import { row } from "../../../components/shared/motion.ts";
  import { app } from "../../../state/app.svelte.ts";

  type Props = { task: Task; onopen: () => void };

  let { task, onopen }: Props = $props();
  const stepsDone = $derived(task.steps.filter((step) => step.done).length);
</script>

<div transition:row {...attrs(item.row, item.divided)}>
  <span {...attrs(item.lead)}>
    <CheckButton
      on={task.done}
      label={task.done ? "Reopen task" : "Complete task"}
      onchange={() => app.toggleTask(task.id)}
    />
  </span>
  <button type="button" onclick={onopen} {...attrs(common.pressable, common.focusRing, item.grow)}>
    <span {...attrs(item.title, task.done && item.titleDone)}>{task.name}</span>
    <span {...attrs(item.meta)}>
      <Tag project={task.project} />
      <span {...attrs(item.dot)}>·</span>
      <span>Due {task.due}</span>
      {#if task.steps.length > 0}
        <span {...attrs(item.dot)}>·</span>
        <span>{stepsDone}/{task.steps.length} steps</span>
      {/if}
    </span>
  </button>
</div>

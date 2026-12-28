<script lang="ts">
  import { untrack } from "svelte";
  import { defaultProject, type TaskField } from "@pomodoro/core/tasks";
  import { Result } from "effect";
  import Button from "../../components/button/Button.svelte";
  import TextField from "../../components/form/TextField.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import { attrs, side } from "./planning.styles.ts";
  import { taskView } from "./selection.svelte.ts";

  let name = $state("");
  let project = $state(untrack(() => app.task?.project ?? defaultProject));
  let due = $state("17:00");
  let step = $state("");
  let failed = $state.raw<{ readonly field: TaskField; readonly message: string }>();

  const errorFor = (field: TaskField): string | undefined =>
    failed?.field === field ? failed.message : undefined;

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const result = app.addTask({ name, project, due, step });
    if (Result.isFailure(result)) {
      failed = result.failure;
      return;
    }
    taskView.select(result.success);
    router.go("today");
  };
</script>

<form novalidate onsubmit={submit} {...attrs(side.form)}>
  <TextField
    label="Task"
    name="name"
    placeholder="e.g. Draft the intro"
    maxlength={120}
    error={errorFor("name")}
    bind:value={name}
  />
  <TextField
    label="Project"
    name="project"
    maxlength={120}
    error={errorFor("project")}
    bind:value={project}
  />
  <TextField
    label="Due today"
    name="due"
    placeholder="HH:MM"
    hint="24-hour time"
    error={errorFor("due")}
    bind:value={due}
  />
  <TextField
    label="First step"
    name="step"
    optional
    placeholder="The smallest next action"
    maxlength={120}
    bind:value={step}
  />
  <div {...attrs(side.formActions)}>
    <Button label="Add task" variant="primary" type="submit" xstyle={side.grow} />
  </div>
</form>

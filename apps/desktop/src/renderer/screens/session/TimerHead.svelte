<script lang="ts">
  import Tag from "../../components/badge/Tag.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import Icon from "../../components/icon/Icon.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import MetaLine from "../../components/display/MetaLine.svelte";
  import { attrs, stage } from "./session.styles.ts";

  type Props = { onchoose: () => void };

  let { onchoose }: Props = $props();

  const task = $derived(app.task);
  const label = $derived(
    app.isActive
      ? app.isRunning
        ? app.isCountUp
          ? "In flow on"
          : "Focusing on"
        : "Paused on"
      : "Up next",
  );
  const stepsDone = $derived(task ? task.steps.filter((step) => step.done).length : 0);
</script>

{#snippet tagPart()}
  {#if task}<Tag project={task.project} />{/if}
{/snippet}
{#snippet duePart()}{#if task}Due {task.due}{/if}{/snippet}
{#snippet stepsPart()}{#if task}{stepsDone} of {task.steps.length} steps{/if}{/snippet}
{#snippet nextPart()}{#if task}Next up: {task.name}{/if}{/snippet}
{#snippet hintPart()}Add a task so each session counts toward it.{/snippet}

<div {...attrs(stage.head)}>
  {#if app.isBreak}
    <div {...attrs(common.overline)}>{app.isLong ? "Long break" : "Short break"}</div>
    <h1 {...attrs(stage.title)}>{app.isLong ? "Take a proper rest" : "Time to stretch"}</h1>
    <p {...attrs(common.paragraph, stage.note)}>
      {app.isLong
        ? `You finished ${app.preset.every} rounds. Step away from the screen for a while.`
        : "Stand up, drink some water and rest your eyes."}
    </p>
  {:else if app.notice === "BreakOver" && !app.isActive}
    <div {...attrs(common.overline)}>Break over</div>
    <h1 {...attrs(stage.title)}>Ready for round {app.roundNo}?</h1>
    <MetaLine parts={task ? [nextPart] : []} />
  {:else if !task}
    <div {...attrs(common.overline)}>No task yet</div>
    <button
      type="button"
      onclick={() => router.go("new-task")}
      {...attrs(
        common.pressable,
        common.focusRing,
        stage.title,
        stage.titleButton,
        stage.placeholder,
      )}
    >
      <span>What will you work on?</span><Icon name="add" size={20} xstyle={stage.titleIcon} />
    </button>
    <MetaLine parts={[hintPart]} />
  {:else}
    <div {...attrs(common.overline)}>{label}</div>
    {#if app.isActive}
      <h1 {...attrs(stage.title)}>{task.name}</h1>
    {:else}
      <button
        type="button"
        title="Change task"
        aria-haspopup="dialog"
        onclick={onchoose}
        {...attrs(common.pressable, common.focusRing, stage.title, stage.titleButton)}
      >
        <span>{task.name}</span><Icon name="down" size={20} xstyle={stage.titleIcon} />
      </button>
    {/if}
    <MetaLine parts={task.steps.length > 0 ? [tagPart, duePart, stepsPart] : [tagPart, duePart]} />
  {/if}
</div>

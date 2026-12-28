<script lang="ts">
  import { app } from "../../state/app.svelte.ts";
  import { attrs, stage } from "./session.styles.ts";

  const every = $derived(app.preset.every);
  const done = $derived(
    app.isBreak ? app.round % every || (app.round ? every : 0) : app.round % every,
  );
  const dots = $derived(Array.from({ length: Math.min(8, every) }, (_, i) => i));
  const summary = $derived(
    app.isBreak || app.notice !== null
      ? `${done} of ${every} rounds done`
      : `Round ${done + 1} of ${every}`,
  );
</script>

{#if app.mode === "Pomodoro"}
  <div {...attrs(stage.rounds)}>
    {#each dots as i (i)}
      <i
        aria-hidden="true"
        {...attrs(
          stage.dot,
          i < done && (app.isBreak ? stage.dotPastRest : stage.dotPast),
          i === done && !app.isBreak && stage.dotNow,
        )}
      ></i>
    {/each}
    <span {...attrs(stage.roundsLabel)}>{summary}</span>
  </div>
{/if}

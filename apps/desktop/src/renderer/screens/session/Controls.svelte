<script lang="ts">
  import Button from "../../components/button/Button.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { attrs, stage } from "./session.styles.ts";

  type Props = { onmore: () => void };

  let { onmore }: Props = $props();

  const breakOver = $derived(app.notice === "BreakOver");
</script>

<div {...attrs(stage.controls)}>
  {#if !app.isActive}
    {#if breakOver}
      <Button
        label="+5 min break"
        size="lg"
        xstyle={stage.sideButton}
        onclick={() => app.startBreak(5)}
      />
    {/if}
    <Button
      label={breakOver ? `Start round ${app.roundNo}` : "Start focus"}
      variant="primary"
      size="xl"
      icon="play"
      xstyle={stage.mainButton}
      onclick={() => app.startFocus()}
    />
  {:else}
    {#if app.isBreak}
      <Button label="Skip" size="lg" icon="skip" xstyle={stage.sideButton} onclick={app.skip} />
    {:else}
      <Button
        label="More"
        size="lg"
        trail="down"
        aria-haspopup="dialog"
        xstyle={stage.sideButton}
        onclick={onmore}
      />
    {/if}
    <Button
      label={app.isRunning ? "Pause" : "Resume"}
      variant="primary"
      size="xl"
      icon={app.isRunning ? "pause" : "play"}
      xstyle={stage.mainButton}
      onclick={app.toggle}
    />
    {#if app.isCountUp}
      <Button
        label="Finish"
        size="lg"
        icon="stop"
        xstyle={stage.sideButton}
        onclick={app.endEarly}
      />
    {:else}
      <Button label="+5 min" size="lg" xstyle={stage.sideButton} onclick={() => app.addTime(5)} />
    {/if}
  {/if}
</div>

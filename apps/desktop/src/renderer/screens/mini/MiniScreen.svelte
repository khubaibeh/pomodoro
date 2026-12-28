<script lang="ts">
  import Button from "../../components/button/Button.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import Companion from "../../components/companion/Companion.svelte";
  import IconButton from "../../components/button/IconButton.svelte";
  import Meter from "../../components/display/Meter.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { readShortcut } from "../shell/shortcuts.ts";
  import { useFrameClock } from "../../components/timer/frame-clock.svelte.ts";
  import {
    actionLabel,
    liveFraction,
    needsFrames,
    phaseAnnouncement,
    phaseName,
  } from "../shell/view.ts";
  import LiveStatus from "../../components/feedback/LiveStatus.svelte";
  import { attrs, mini } from "./mini.styles.ts";

  const done = $derived(app.review !== undefined && !app.isActive);
  const tone = $derived(
    done || app.isRunning ? (app.isBreak ? "rest" : "focus") : app.isBreak ? "rest" : "none",
  );
  const title = $derived(
    done
      ? (app.taskById(app.review?.taskId ?? null)?.name ?? "Untitled session")
      : app.isBreak
        ? "Time to stretch"
        : (app.task?.name ?? "No task chosen"),
  );

  const clock = useFrameClock(needsFrames, app.time);
  const progress = $derived(liveFraction(clock));

  const onkeydown = (event: KeyboardEvent): void => {
    const shortcut = readShortcut(event);
    if (shortcut === "mini") app.closeMini();
    else if (shortcut === "toggle" && !done) {
      event.preventDefault();
      app.toggle();
    }
  };
</script>

<svelte:window {onkeydown} />

<LiveStatus text={phaseAnnouncement()} />

<main aria-label="Mini timer" data-drag-region {...attrs(mini.root)}>
  <IconButton
    icon="expand"
    label="Back to full window"
    variant="ghost"
    onclick={app.closeMini}
    xstyle={mini.expand}
  />
  <Companion pet={app.settings.pet} pose={app.pose} size={60} xstyle={mini.sprite} />
  <div {...attrs(mini.body)}>
    <span
      {...attrs(
        common.overline,
        mini.overline,
        tone === "focus" && mini.overlineFocus,
        tone === "rest" && mini.overlineRest,
      )}
    >
      {done ? "Session complete" : phaseName()}
    </span>
    <strong {...attrs(mini.title)}>{title}</strong>
  </div>
  {#if done}
    <Button label="Rate it" variant="primary" size="sm" icon="sparkle" onclick={app.showReview} />
  {:else}
    <time {...attrs(mini.time, app.isPaused && mini.timePaused)}>{app.clock}</time>
    <IconButton
      icon={app.isRunning ? "pause" : "play"}
      label={actionLabel()}
      variant="primary"
      onclick={app.toggle}
      xstyle={mini.play}
    />
  {/if}
  {#if !done && app.isActive}
    <Meter
      percent={progress * 100}
      label="Session progress"
      tone={app.isBreak ? "rest" : "accent"}
      xstyle={mini.meter}
      fillStyle={mini.meterFill}
    />
  {/if}
</main>

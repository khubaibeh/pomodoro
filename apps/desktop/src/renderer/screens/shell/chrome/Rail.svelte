<script lang="ts">
  import { pointsPerStage } from "@pomodoro/core/companion";
  import { common } from "../../../components/shared/common.styles.ts";
  import Companion from "../../../components/companion/Companion.svelte";
  import Icon from "../../../components/icon/Icon.svelte";
  import type { IconName } from "../../../components/icon/icons.ts";
  import Meter from "../../../components/display/Meter.svelte";
  import Ring from "../../../components/timer/Ring.svelte";
  import { useFrameClock } from "../../../components/timer/frame-clock.svelte.ts";
  import { liveFraction, needsFrames } from "../view.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { router, type Route } from "../router.svelte.ts";
  import { attrs, shell } from "../shell.styles.ts";

  type NavLink = { route: Route; label: string; icon: IconName; kids: ReadonlyArray<Route> };

  const groups: ReadonlyArray<{ label: string; links: ReadonlyArray<NavLink> }> = [
    {
      label: "Focus",
      links: [
        { route: "timer", label: "Timer", icon: "timer", kids: ["review"] },
        { route: "presets", label: "Presets", icon: "presets", kids: ["custom"] },
        { route: "sound", label: "Sound mix", icon: "sound", kids: [] },
      ],
    },
    {
      label: "Plan",
      links: [
        { route: "today", label: "Tasks", icon: "tasks", kids: ["task", "new-task"] },
        { route: "habits", label: "Habits", icon: "habits", kids: [] },
      ],
    },
    {
      label: "Insights",
      links: [
        { route: "log", label: "Time log", icon: "history", kids: ["details", "add-time"] },
        { route: "week", label: "Reports", icon: "reports", kids: ["projects"] },
      ],
    },
  ];

  const settingsLink: NavLink = {
    route: "settings",
    label: "Settings",
    icon: "settings",
    kids: ["pair", "protection", "unlock"],
  };

  const open = $derived(app.tasks.filter((task) => !task.done).length);
  const showLive = $derived(app.isActive && router.route !== "timer" && router.route !== "review");
  const showReview = $derived(app.isAwaitingReview && router.route !== "review");
  const clock = useFrameClock(() => showLive && needsFrames(), app.time);
  const remaining = $derived(1 - liveFraction(clock));
</script>

{#snippet navLink(link: NavLink)}
  {const current = $derived(router.route === link.route || link.kids.includes(router.route))}
  <button
    type="button"
    title={link.label}
    aria-current={current ? "page" : undefined}
    onclick={() => router.go(link.route)}
    {...attrs(common.pressable, common.focusRing, shell.navItem, current && shell.navCurrent)}
  >
    <Icon name={link.icon} size={18} xstyle={current ? shell.navIconCurrent : undefined} />
    <span {...attrs(shell.hideCompact)}>{link.label}</span>
    {#if link.route === "today" && open > 0}<span {...attrs(shell.navCount)}>{open}</span>{/if}
  </button>
{/snippet}

<nav aria-label="Main" {...attrs(shell.rail)}>
  <div {...attrs(shell.brand)}>
    <span aria-hidden="true" {...attrs(shell.brandMark)}>
      <span {...attrs(shell.brandDot)}></span>
    </span>
    <span {...attrs(shell.hideCompact)}>Companion</span>
  </div>
  {#each groups as group (group.label)}
    <div {...attrs(common.overline, shell.navLabel)}>{group.label}</div>
    {#each group.links as link (link.route)}{@render navLink(link)}{/each}
  {/each}
  <span {...attrs(common.spacer)}></span>
  {#if showReview}
    <button
      type="button"
      title="Rate your session"
      onclick={() => router.go("review")}
      {...attrs(common.pressable, common.focusRing, shell.liveCard)}
    >
      <span {...attrs(shell.liveRing, shell.reviewMark)}><Icon name="sparkle" size={18} /></span>
      <span {...attrs(shell.liveLabel)}>Session complete</span>
      <b {...attrs(shell.reviewText)}>Rate it</b>
    </button>
  {:else if showLive}
    <button
      type="button"
      title="Back to timer"
      onclick={() => router.go("timer")}
      {...attrs(
        common.pressable,
        common.focusRing,
        shell.liveCard,
        app.isBreak && shell.liveCardRest,
      )}
    >
      <span {...attrs(shell.liveRing)}>
        <Ring {remaining} tone={app.isBreak ? "rest" : "focus"} />
      </span>
      <span {...attrs(shell.liveLabel)}>{app.isBreak ? "Break" : (app.task?.name ?? "Focus")}</span>
      <b {...attrs(shell.liveTime)}><time>{app.clock}</time></b>
    </button>
  {/if}
  <button
    type="button"
    title="Room"
    aria-current={router.route === "room" ? "page" : undefined}
    onclick={() => router.go("room")}
    {...attrs(common.pressable, common.focusRing, shell.buddyCard)}
  >
    <Companion
      pet={app.settings.pet}
      pose={app.poseIn(router.route === "room" ? "greet" : "plain")}
      size={56}
      alt="none"
      xstyle={shell.buddySprite}
    />
    <span {...attrs(shell.hideCompact)}>
      <b {...attrs(shell.buddyName)}>{app.companion.name}</b>
      <small {...attrs(shell.buddyStage)}>
        Stage {app.room.stage} · {app.room.stagePoints} / {pointsPerStage}
      </small>
    </span>
    <Meter percent={app.room.fraction * 100} label="Room progress" xstyle={shell.buddyMeter} />
  </button>
  {@render navLink(settingsLink)}
</nav>

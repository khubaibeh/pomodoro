<script lang="ts">
  import Dial from "../../components/timer/Dial.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { useFrameClock } from "../../components/timer/frame-clock.svelte.ts";
  import { liveFraction, needsFrames } from "../shell/view.ts";
  import Agenda from "./agenda/Agenda.svelte";
  import ChooseTaskDialog from "./sheets/ChooseTaskDialog.svelte";
  import Controls from "./stage/Controls.svelte";
  import Hints from "./stage/Hints.svelte";
  import { timerLayout } from "./agenda/layout.svelte.ts";
  import ModeDialog from "./sheets/ModeDialog.svelte";
  import Rounds from "./stage/Rounds.svelte";
  import SessionControlsDialog from "./sheets/SessionControlsDialog.svelte";
  import SetupPill from "./stage/SetupPill.svelte";
  import TimerHead from "./stage/TimerHead.svelte";
  import { attrs, stage } from "./session.styles.ts";

  type Sheet = "none" | "choose" | "controls" | "modes";

  let sheets = $derived<{ readonly active: boolean; readonly open: Sheet }>({
    active: app.isActive,
    open: "none",
  });
  const show = (open: Sheet): void => {
    sheets = { active: app.isActive, open };
  };
  const close = (): void => show("none");

  const dialLabel = $derived(
    app.isActive ? app.phaseLabel : app.traits.countUp ? "Count up" : `${app.plan.work} min focus`,
  );
  const clock = useFrameClock(needsFrames, app.time);
  const progress = $derived(liveFraction(clock));
  const dialState = $derived(app.isRunning ? "running" : app.isPaused ? "paused" : "idle");
</script>

<section aria-label="Timer" {...attrs(stage.root)}>
  <SetupPill onmodes={() => show("modes")} />
  <TimerHead onchoose={() => show("choose")} />
  <Dial
    gone={app.isCountUp ? 1 - progress : progress}
    time={app.clock}
    label={dialLabel}
    tone={app.isBreak ? "rest" : "focus"}
    state={dialState}
  />
  <Rounds />
  <Controls onmore={() => show("controls")} />
  {#if !app.isBreak}<Hints />{/if}
</section>
{#if timerLayout.agendaOpen}<Agenda />{/if}

<ChooseTaskDialog open={sheets.open === "choose"} onclose={close} />
<SessionControlsDialog open={sheets.open === "controls"} onclose={close} />
<ModeDialog open={sheets.open === "modes"} onclose={close} />

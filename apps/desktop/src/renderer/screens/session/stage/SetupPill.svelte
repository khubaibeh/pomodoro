<script lang="ts">
  import { minute } from "@pomodoro/core/model";
  import { common } from "../../../components/shared/common.styles.ts";
  import Icon from "../../../components/icon/Icon.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { router } from "../../shell/router.svelte.ts";
  import { attrs, stage } from "../session.styles.ts";

  type Props = { onmodes: () => void };

  let { onmodes }: Props = $props();
</script>

<div
  title={app.isActive ? "Mode and preset are locked until this session ends" : undefined}
  {...attrs(stage.pill)}
>
  {#if app.isActive}
    <span {...attrs(stage.pillPart)}>{app.isBreak ? "Break" : app.mode}</span>
    <span aria-hidden="true" {...attrs(stage.pillSep)}></span>
    <span {...attrs(stage.pillPart)}>
      {#if app.isBreak}
        {Math.round(app.total / minute)} min
      {:else if app.isCountUp}
        Count up
      {:else}
        {app.preset.name} · {Math.round(app.total / minute)} min
      {/if}
    </span>
  {:else}
    <button
      type="button"
      aria-haspopup="dialog"
      onclick={onmodes}
      {...attrs(common.pressable, common.focusRing, stage.pillPart, stage.pillButton)}
    >
      {app.mode}<Icon name="down" size={14} />
    </button>
    {#if !app.traits.countUp}
      <span aria-hidden="true" {...attrs(stage.pillSep)}></span>
      <button
        type="button"
        onclick={() => router.go("presets")}
        {...attrs(common.pressable, common.focusRing, stage.pillPart, stage.pillButton)}
      >
        {app.preset.name} · {app.plan.work}/{app.plan.rest}<Icon name="down" size={14} />
      </button>
    {/if}
  {/if}
</div>

<script lang="ts">
  import type { Preset } from "@pomodoro/core/model";
  import Notice from "../../components/feedback/Notice.svelte";
  import Icon from "../../components/icon/Icon.svelte";
  import Page from "../../components/layout/Page.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import { attrs, page, presets } from "./setup.styles.ts";

  const segments = (preset: Preset) => {
    const count = Math.min(4, preset.every);
    return Array.from({ length: count }, (_, index) => ({
      work: preset.work,
      rest: index === count - 1 ? preset.long : preset.rest,
      long: index === count - 1,
    }));
  };
</script>

<Page title="Presets" sub="Choose how long you focus and rest." width="narrow">
  {#if app.isActive}
    <div {...attrs(page.alert)}>
      <Notice icon="lock" text="You can switch presets when this session ends." />
    </div>
  {/if}
  <div {...attrs(presets.grid)}>
    {#each app.presets as preset (preset.id)}
      {const chosen = $derived(preset.id === app.preset.id)}
      <button
        type="button"
        aria-pressed={chosen}
        disabled={app.isActive}
        onclick={() => {
          app.choosePreset(preset.id);
          router.go("timer");
        }}
        {...attrs(
          common.pressable,
          common.focusRing,
          presets.card,
          chosen && presets.chosen,
          app.isActive && !chosen && presets.locked,
        )}
      >
        <b {...attrs(presets.name)}>{preset.name}</b>
        <span aria-hidden="true" {...attrs(presets.bar)}>
          {#each segments(preset) as segment, index (index)}
            <i {...attrs(presets.segment(segment.work), presets.work)}></i>
            <i
              {...attrs(presets.segment(segment.rest), segment.long ? presets.long : presets.rest)}
            ></i>
          {/each}
        </span>
        <span {...attrs(common.caption)}>
          {preset.work} min focus · {preset.rest} min break · long {preset.long} min every
          {preset.every}
        </span>
        {#if chosen}
          <span aria-hidden="true" {...attrs(presets.tick)}>
            <Icon name="check" size={12} strokeWidth={3.2} />
          </span>
        {/if}
      </button>
    {/each}
    <button
      type="button"
      onclick={() => router.go("custom")}
      {...attrs(common.pressable, common.focusRing, presets.card, presets.add)}
    >
      <Icon name="add" size={18} />New preset
    </button>
  </div>
</Page>

<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import Dialog from "../../../components/overlay/Dialog.svelte";
  import Item from "../../../components/list/Item.svelte";
  import LeadIcon from "../../../components/list/LeadIcon.svelte";
  import List from "../../../components/list/List.svelte";
  import type { IconName } from "../../../components/icon/icons.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { attrs, choose } from "./sheets.styles.ts";

  type Props = { open: boolean; onclose: () => void };

  let { open, onclose }: Props = $props();

  const act = (run: () => void) => (): void => {
    onclose();
    run();
  };
</script>

{#snippet control(title: string, detail: string, icon: IconName, run: () => void)}
  <Item {title} onclick={act(run)}>
    {#snippet lead()}<LeadIcon name={icon} />{/snippet}
    {#snippet meta()}{detail}{/snippet}
  </Item>
{/snippet}

<Dialog {open} label="Session controls" title="Session controls" {onclose}>
  <div {...attrs(choose.list)}>
    <List variant="inset">
      {#if !app.isCountUp}
        {@render control("Add 5 minutes", "Keep going on this task", "add", () => app.addTime(5))}
      {/if}
      {#if app.mode === "Pomodoro"}
        {@render control("Skip to break", "Logs the time, earns no points", "skip", app.skip)}
      {/if}
      {@render control("Mini view", "Keep the timer on top of other windows", "mini", app.openMini)}
      {@render control(
        app.isCountUp ? "Finish session" : "End early",
        `Save ${formatDuration(app.elapsed)} and review it`,
        "stop",
        app.endEarly,
      )}
    </List>
  </div>
</Dialog>

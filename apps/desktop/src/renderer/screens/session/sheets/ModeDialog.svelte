<script lang="ts">
  import type { Mode } from "@pomodoro/core/model";
  import Dialog from "../../../components/overlay/Dialog.svelte";
  import Icon from "../../../components/icon/Icon.svelte";
  import type { IconName } from "../../../components/icon/icons.ts";
  import Item from "../../../components/list/Item.svelte";
  import LeadIcon from "../../../components/list/LeadIcon.svelte";
  import List from "../../../components/list/List.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { attrs, choose } from "./sheets.styles.ts";

  type Props = { open: boolean; onclose: () => void };

  let { open, onclose }: Props = $props();

  const modes: ReadonlyArray<{ mode: Mode; info: string; icon: IconName }> = [
    { mode: "Pomodoro", info: "Focus and break in rounds", icon: "timer" },
    { mode: "Flow", info: "Count up while you work, with no break", icon: "wave" },
    { mode: "Countdown", info: "One timed session, no rounds", icon: "clock" },
    { mode: "Stopwatch", info: "Count up until you stop", icon: "target" },
  ];
</script>

<Dialog {open} label="Timer mode" title="Timer mode" {onclose}>
  <div {...attrs(choose.list)}>
    <List variant="inset">
      {#each modes as entry (entry.mode)}
        {const current = $derived(app.mode === entry.mode)}
        <Item
          title={entry.mode}
          {current}
          onclick={() => {
            app.setMode(entry.mode);
            onclose();
          }}
        >
          {#snippet lead()}<LeadIcon name={entry.icon} />{/snippet}
          {#snippet meta()}{entry.info}{/snippet}
          {#snippet trail()}
            {#if current}<Icon name="check" size={18} xstyle={choose.check} />{/if}
          {/snippet}
        </Item>
      {/each}
    </List>
  </div>
</Dialog>

<script lang="ts">
  import type { Snippet } from "svelte";
  import Page from "../../components/layout/Page.svelte";
  import Item from "../../components/list/Item.svelte";
  import LeadIcon from "../../components/list/LeadIcon.svelte";
  import LinkRow from "../../components/list/LinkRow.svelte";
  import List from "../../components/list/List.svelte";
  import SwitchRow from "../../components/list/SwitchRow.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import ConfirmDialog from "../../components/overlay/ConfirmDialog.svelte";
  import { keepsChanges } from "@pomodoro/core/status";
  import CsvStatus from "./CsvStatus.svelte";
  import { watcherLabel } from "./watcher.ts";
  import { attrs, groups } from "./settings.styles.ts";

  let clearing = $state(false);

  const kept = $derived(keepsChanges(app.storage));
  const protection = $derived(watcherLabel(app.protection) ?? (app.settings.quiet ? "On" : "Off"));
</script>

{#snippet group(title: string, rows: Snippet)}
  <section aria-label={title} {...attrs(groups.group)}>
    <div {...attrs(common.overline, groups.label)}>{title}</div>
    <List variant="card">{@render rows()}</List>
  </section>
{/snippet}

{#snippet general()}
  <SwitchRow
    title="Dark mode"
    icon="moon"
    on={app.settings.dark}
    onchange={(on) => app.updateSettings({ dark: on })}
  />
  <SwitchRow
    title="Demo speed 60×"
    meta="One minute takes one second"
    icon="clock"
    on={app.settings.fast}
    onchange={app.setFast}
  />
  <SwitchRow
    title="Open at login"
    meta="Start Companion when you sign in"
    icon="desktop"
    on={app.openAtLogin}
    onchange={app.setOpenAtLogin}
  />
{/snippet}

{#snippet focus()}
  <LinkRow
    title="Presets"
    icon="presets"
    value={app.preset.name}
    onclick={() => router.go("presets")}
  />
  <LinkRow title="Sound mix" icon="sound" onclick={() => router.go("sound")} />
  <LinkRow
    title="Focus protection"
    icon="shield"
    value={protection}
    onclick={() => router.go("protection")}
  />
{/snippet}

{#snippet devices()}
  <LinkRow
    title="Link a phone"
    icon="phone"
    value={app.settings.paired ? "Linked" : "Not linked"}
    onclick={() => router.go("pair")}
  />
{/snippet}

{#snippet data()}
  <Item title="Export CSV" onclick={app.exportCsv}>
    {#snippet lead()}<LeadIcon name="download" />{/snippet}
    {#snippet meta()}All sessions with start, end, rating and note{/snippet}
  </Item>
  <LinkRow
    title="Full access"
    icon="sparkle"
    value={app.settings.owned ? "Owned" : "$3.99"}
    onclick={() => router.go("unlock")}
  />
  <Item title="Clear all data" onclick={() => (clearing = true)}>
    {#snippet lead()}<LeadIcon name="trash" xstyle={groups.dangerIcon} />{/snippet}
    {#snippet meta()}Sessions, tasks, habits and settings{/snippet}
  </Item>
{/snippet}

<Page title="Settings" width="narrow">
  {@render group("General", general)}
  {@render group("Focus", focus)}
  {@render group("Devices", devices)}
  {@render group("Data", data)}
  <CsvStatus />
</Page>

<ConfirmDialog
  open={clearing}
  title="Clear all data?"
  text={
    kept
      ? "Sessions, tasks, habits, presets and your room leave this PC. You can't undo this."
      : "Companion can't save right now, so this clears what you see but won't be kept after you quit."
  }
  icon="trash"
  confirmLabel="Clear all data"
  onconfirm={() => {
    app.clearAllData();
    clearing = false;
  }}
  onclose={() => (clearing = false)}
/>

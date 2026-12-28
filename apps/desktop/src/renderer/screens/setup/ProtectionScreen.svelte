<script lang="ts">
  import type { BlockedCategory } from "@pomodoro/core/blocking";
  import { Watcher } from "@pomodoro/core/status";
  import Badge from "../../components/badge/Badge.svelte";
  import Button from "../../components/button/Button.svelte";
  import Notice from "../../components/feedback/Notice.svelte";
  import type { IconName } from "../../components/icon/icons.ts";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import List from "../../components/list/List.svelte";
  import SwitchRow from "../../components/list/SwitchRow.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { watcherBadge } from "../settings/watcher.ts";
  import BlockedScreen from "./BlockedScreen.svelte";
  import { attrs, page } from "./setup.styles.ts";

  const groups: ReadonlyArray<{
    id: BlockedCategory;
    name: string;
    icon: IconName;
    apps: string;
  }> = [
    { id: "social", name: "Social apps", icon: "apps", apps: "Instagram, TikTok, Facebook, X" },
    { id: "shorts", name: "Short videos", icon: "video", apps: "YouTube Shorts, Reels" },
    { id: "messages", name: "Messages", icon: "message", apps: "WhatsApp, Telegram" },
  ];

  let previewing = $state(false);

  const status = $derived(watcherBadge(app.protection));
  const failure = $derived(
    Watcher.guards.Failed(app.protection) ? app.protection.reason : undefined,
  );

  const setBlocked = (category: BlockedCategory, on: boolean): void => {
    app.updateSettings({ blocked: { ...app.settings.blocked, [category]: on } });
  };
</script>

{#snippet watchState()}
  {#if status}<Badge label={status.label} tone={status.tone} />{/if}
{/snippet}

<Page title="Focus protection" sub="Keep distractions away while a session runs." width="narrow">
  <List>
    <SwitchRow
      title="Do Not Disturb"
      meta="Silence Companion alerts while you focus"
      icon="moon"
      on={app.settings.quiet}
      onchange={(on) => app.updateSettings({ quiet: on })}
    />
  </List>
  <Section title="Block during focus" action={status ? watchState : undefined}>
    {#if failure !== undefined}
      <div {...attrs(page.alert)}>
        <Notice icon="alert" tone="danger" text={`Blocking stopped: ${failure}`} />
      </div>
    {/if}
    <List>
      {#each groups as group (group.id)}
        <SwitchRow
          title={group.name}
          meta={group.apps}
          icon={group.icon}
          on={app.settings.blocked[group.id]}
          onchange={(on) => setBlocked(group.id, on)}
        />
      {/each}
    </List>
  </Section>
  <Section>
    <Button
      label="Preview blocked screen"
      variant="outline"
      icon="shield"
      onclick={() => (previewing = true)}
    />
  </Section>
  <div {...attrs(page.notice)}>
    <Notice
      icon="info"
      text="Companion can't close other apps. It calls you back when one opens."
    />
  </div>
</Page>

{#if previewing}
  <BlockedScreen
    hit={{ category: "social", app: "Instagram" }}
    onclose={() => (previewing = false)}
  />
{/if}

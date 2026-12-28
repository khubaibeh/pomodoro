<script lang="ts">
  import Button from "../../components/button/Button.svelte";
  import Badge from "../../components/badge/Badge.svelte";
  import KV from "../../components/display/KV.svelte";
  import Notice from "../../components/feedback/Notice.svelte";
  import Spinner from "../../components/feedback/Spinner.svelte";
  import Icon from "../../components/icon/Icon.svelte";
  import Card from "../../components/layout/Card.svelte";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import QrCode from "./QrCode.svelte";
  import { attrs, pair } from "./settings.styles.ts";

  const steps = [
    { title: "Open Companion on your phone", text: "Go to Settings, then Link a PC." },
    { title: "Scan this code", text: "Both devices need the same Wi-Fi network." },
    { title: "Confirm the six digits", text: "They appear on both screens." },
  ];
</script>

{#if app.settings.paired}
  <Page
    title="Phone linked"
    sub="Your phone and PC share sessions, tasks and the room."
    width="narrow"
  >
    <Card>
      <div {...attrs(pair.device)}>
        <span aria-hidden="true" {...attrs(pair.deviceIcon)}><Icon name="phone" size={24} /></span>
        <div {...attrs(pair.deviceBody)}>
          <b>Your phone</b>
          <span {...attrs(common.caption)}>Linked to this PC</span>
        </div>
        <Badge label="Synced" tone="success" />
      </div>
      <hr {...attrs(pair.divider)} />
      <div>
        <KV label="Sessions synced" value={String(app.log.length)} />
        <KV label="Encryption" value="End to end" />
      </div>
    </Card>
    <Section>
      <Notice
        icon="shield"
        tone="success"
        text="Sessions, tasks and your room sync over your local network. Nothing goes to a server."
      />
    </Section>
    <Section>
      <Button
        label="Unlink phone"
        variant="dangerGhost"
        icon="close"
        onclick={() => app.updateSettings({ paired: false })}
      />
    </Section>
  </Page>
{:else}
  <Page
    title="Link a phone"
    sub="Sync sessions, tasks and your room between phone and PC."
    width="narrow"
  >
    <div {...attrs(pair.grid)}>
      <QrCode />
      <ol {...attrs(pair.steps)}>
        {#each steps as step, index (step.title)}
          <li {...attrs(pair.step)}>
            <span aria-hidden="true" {...attrs(pair.number)}>{index + 1}</span>
            <span><b {...attrs(pair.stepTitle)}>{step.title}</b>{step.text}</span>
          </li>
        {/each}
      </ol>
    </div>
    <div role="status" {...attrs(pair.waiting)}><Spinner />Waiting for your phone…</div>
    <Section>
      <Notice
        icon="lock"
        text="Preview only. Pairing isn't built yet, so this button marks the phone as linked."
      />
    </Section>
    <Section space="sm">
      <Button
        label="Mark as linked"
        variant="outline"
        icon="link"
        onclick={() => app.updateSettings({ paired: true })}
      />
    </Section>
  </Page>
{/if}

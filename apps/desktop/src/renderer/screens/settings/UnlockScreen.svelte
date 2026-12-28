<script lang="ts">
  import Button from "../../components/button/Button.svelte";
  import Emblem from "../../components/feedback/Emblem.svelte";
  import Notice from "../../components/feedback/Notice.svelte";
  import Icon from "../../components/icon/Icon.svelte";
  import Card from "../../components/layout/Card.svelte";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import Item from "../../components/list/Item.svelte";
  import List from "../../components/list/List.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import { attrs, unlock } from "./settings.styles.ts";

  const features = [
    "Unlimited projects and tasks",
    "Full history and reports",
    "Every room stage and item",
    "Phone and PC sync",
    "App blocking and mini window",
    "All future updates",
  ];
</script>

{#snippet featureList()}
  <List label="Included" variant="compact">
    {#each features as feature (feature)}
      <Item title={feature}>
        {#snippet lead()}
          <span {...attrs(unlock.featureLead)}>
            <Icon name="check" size={14} strokeWidth={2.5} />
          </span>
        {/snippet}
      </Item>
    {/each}
  </List>
{/snippet}

{#if app.settings.owned}
  <Page title="Full access" width="narrow">
    <Card tone="rest" align="center">
      <Emblem icon="check" tone="success" />
      <h2 {...attrs(common.heading, unlock.ownedTitle)}>You own Full access</h2>
      <p {...attrs(unlock.ownedText)}>
        Thank you. Everything below is yours on both devices, forever.
      </p>
    </Card>
    <div {...attrs(unlock.ownedList)}>{@render featureList()}</div>
  </Page>
{:else}
  <Page
    title="Full access"
    sub="The timer, tasks and CSV export stay free. One payment unlocks the rest."
    width="narrow"
  >
    <Card>
      <div {...attrs(unlock.price)}>
        <b {...attrs(unlock.amount)}>$3.99</b>
        <span {...attrs(common.caption)}>once · no subscription</span>
      </div>
      <div {...attrs(unlock.features)}>{@render featureList()}</div>
      <div {...attrs(unlock.buy)}>
        <Button
          label="Unlock for $3.99"
          variant="primary"
          size="lg"
          block
          onclick={() => app.updateSettings({ owned: true })}
        />
      </div>
    </Card>
    <Section space="sm">
      <Notice
        icon="lock"
        text="Preview only. Purchases aren't built yet, so this unlocks without payment."
      />
    </Section>
  </Page>
{/if}

<script lang="ts">
  import IconButton from "../../components/button/IconButton.svelte";
  import Range from "../../components/form/Range.svelte";
  import type { IconName } from "../../components/icon/icons.ts";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import LeadIcon from "../../components/list/LeadIcon.svelte";
  import List from "../../components/list/List.svelte";
  import SwitchRow from "../../components/list/SwitchRow.svelte";
  import type { SoundChannel } from "../../audio/sound.ts";
  import { Preview, app } from "../../state/app.svelte.ts";
  import { attrs, mix } from "./setup.styles.ts";

  const channels: ReadonlyArray<{ id: SoundChannel; name: string; icon: IconName }> = [
    { id: "rain", name: "Rain", icon: "rain" },
    { id: "cafe", name: "Café", icon: "coffee" },
    { id: "brown", name: "Brown noise", icon: "wave" },
  ];

  const mixNow = $derived(Preview.$is("Mix")(app.preview) ? app.preview.mix : app.settings.mix);

  const drag = (channel: SoundChannel, level: number): void => {
    app.previewMix({ ...mixNow, [channel]: level });
  };

  const setLevel = (channel: SoundChannel, level: number): void => {
    app.updateSettings({ mix: { ...app.settings.mix, [channel]: level } });
  };
</script>

<Page
  title="Sound mix"
  sub={`Blend background sounds for ${app.preset.name} sessions.`}
  width="narrow"
>
  <div>
    {#each channels as channel (channel.id)}
      {const level = $derived(mixNow[channel.id])}
      <div {...attrs(mix.row)}>
        <LeadIcon name={channel.icon} xstyle={mix.icon} />
        <span {...attrs(mix.name)}>{channel.name}</span>
        <div {...attrs(mix.slider)}>
          <Range
            label={channel.name}
            value={level}
            valueText={`${level}%`}
            oninput={(value) => drag(channel.id, value)}
            onchange={(value) => setLevel(channel.id, value)}
          />
        </div>
        <output {...attrs(mix.level)}>{level}%</output>
        <IconButton
          icon="play"
          label={`Preview ${channel.name}`}
          size="sm"
          onclick={() => app.previewSound(channel.id)}
          xstyle={mix.preview}
        />
      </div>
    {/each}
  </div>
  <Section>
    <List>
      <SwitchRow
        title="Play during focus only"
        meta="Fades out for breaks"
        on={app.settings.soundFocusOnly}
        onchange={(on) => app.updateSettings({ soundFocusOnly: on })}
      />
    </List>
  </Section>
</Page>

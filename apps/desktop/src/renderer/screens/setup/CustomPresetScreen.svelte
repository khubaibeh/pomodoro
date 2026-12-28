<script lang="ts">
  import type { PresetField } from "@pomodoro/core/presets";
  import { Result } from "effect";
  import Button from "../../components/button/Button.svelte";
  import FieldRow from "../../components/form/FieldRow.svelte";
  import TextField from "../../components/form/TextField.svelte";
  import Page from "../../components/layout/Page.svelte";
  import List from "../../components/list/List.svelte";
  import SwitchRow from "../../components/list/SwitchRow.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import { attrs, form } from "./setup.styles.ts";

  let name = $state("");
  let work = $state("40");
  let rest = $state("10");
  let long = $state("20");
  let every = $state("4");
  let auto = $state(false);
  let failure = $state.raw<{ field: PresetField; message: string } | undefined>();

  const errorFor = (field: PresetField) => (failure?.field === field ? failure.message : undefined);

  const save = (event: SubmitEvent): void => {
    event.preventDefault();
    const result = app.addPreset({
      name,
      work: Number(work),
      rest: Number(rest),
      long: Number(long),
      every: Number(every),
      auto,
    });
    if (Result.isFailure(result)) {
      failure = result.failure;
      return;
    }
    router.go("timer");
  };
</script>

<Page title="New preset" sub="Set your own focus and break lengths." width="narrow">
  <form onsubmit={save} novalidate {...attrs(form.root)}>
    <TextField
      label="Name"
      name="name"
      placeholder="e.g. Study"
      bind:value={name}
      error={errorFor("name")}
      maxlength={120}
    />
    <FieldRow>
      <TextField
        label="Focus"
        name="work"
        type="number"
        inputmode="numeric"
        suffix="min"
        bind:value={work}
        error={errorFor("work")}
      />
      <TextField
        label="Break"
        name="rest"
        type="number"
        inputmode="numeric"
        suffix="min"
        bind:value={rest}
        error={errorFor("rest")}
      />
    </FieldRow>
    <FieldRow>
      <TextField
        label="Long break"
        name="long"
        type="number"
        inputmode="numeric"
        suffix="min"
        bind:value={long}
        error={errorFor("long")}
      />
      <TextField
        label="Long break every"
        name="every"
        type="number"
        inputmode="numeric"
        suffix="rounds"
        bind:value={every}
        error={errorFor("every")}
      />
    </FieldRow>
    <List>
      <SwitchRow
        title="Start the next phase automatically"
        meta="Breaks and focus rounds follow each other"
        on={auto}
        onchange={(on) => (auto = on)}
      />
    </List>
    <div {...attrs(form.actions)}>
      <Button type="submit" label="Save and use" variant="primary" xstyle={form.action} />
      <Button
        label="Cancel"
        variant="outline"
        onclick={() => router.go("presets")}
        xstyle={form.action}
      />
    </div>
  </form>
</Page>

<script lang="ts">
  import { Storage } from "@pomodoro/core/status";
  import Notice from "../../../components/feedback/Notice.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { attrs, shell } from "../shell.styles.ts";

  const messageOf = (storage: Storage): string | undefined =>
    Storage.match(storage, {
      Writable: () => undefined,
      ReadOnlyNewer: () =>
        "A newer version of Companion saved this data. You can look around, but changes won't be kept.",
      Memory: () => "Companion can't open its data file, so changes won't be kept after you quit.",
      Recovered: (state) =>
        `Companion found a damaged data file and started fresh. The old file is at ${state.badPath}.`,
    });

  const message = $derived(messageOf(app.storage));
  const kept = $derived(Storage.guards.Recovered(app.storage));
</script>

{#if message}
  <div {...attrs(shell.banner)}>
    <Notice icon={kept ? "info" : "alert"} tone={kept ? "accent" : "danger"} text={message} />
  </div>
{/if}

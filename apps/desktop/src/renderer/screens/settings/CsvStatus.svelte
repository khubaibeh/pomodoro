<script lang="ts">
  import { onDestroy } from "svelte";
  import Notice from "../../components/feedback/Notice.svelte";
  import { CsvExport, app } from "../../state/app.svelte.ts";
  import { attrs, groups } from "./settings.styles.ts";

  onDestroy(app.clearCsvExport);
</script>

<div role="status">
  {#if CsvExport.$is("Saved")(app.csvExport)}
    <div {...attrs(groups.notice)}>
      <Notice icon="check" tone="success" text="CSV saved." />
    </div>
  {/if}
</div>
{#if CsvExport.$is("Failed")(app.csvExport)}
  <div {...attrs(groups.notice)}>
    <Notice icon="alert" tone="danger" text="Couldn't save the CSV. Try again." />
  </div>
{/if}

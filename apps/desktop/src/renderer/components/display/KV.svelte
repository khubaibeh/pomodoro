<script lang="ts">
  import { attrs, kv } from "./display.styles.ts";

  type Props = { label: string; value: string };

  let { label, value }: Props = $props();
</script>

<div {...attrs(kv.row)}><span>{label}</span><b {...attrs(kv.value)}>{value}</b></div>

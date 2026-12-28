<script lang="ts">
  import { attrs, kbd } from "./display.styles.ts";

  type Props = { label: string };

  let { label }: Props = $props();
</script>

<kbd {...attrs(kbd.key)}>{label}</kbd>

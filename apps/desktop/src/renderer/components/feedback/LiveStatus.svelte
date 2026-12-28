<script lang="ts">
  import { attrs, common } from "../shared/common.styles.ts";

  type Props = { text: string };

  let { text }: Props = $props();
</script>

<p role="status" aria-live="polite" {...attrs(common.srOnly)}>{text}</p>

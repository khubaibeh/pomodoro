<script lang="ts">
  import Button from "../button/Button.svelte";
  import Notice from "../feedback/Notice.svelte";

  type Props = { onreload: () => void };

  let { onreload }: Props = $props();
</script>

<div role="status">
  <Notice
    icon="info"
    tone="accent"
    text="This changed in another window. Saving keeps your version."
  />
</div>
<Button label="Use the latest version" variant="ghost" size="sm" onclick={onreload} />

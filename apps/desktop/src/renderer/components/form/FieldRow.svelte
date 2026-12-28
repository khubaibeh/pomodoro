<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../icon/Icon.svelte";
  import { provideRowErrorId } from "./field-row-context.ts";
  import { attrs, field } from "./field.styles.ts";

  type Props = { error?: string | undefined; children: Snippet };

  let { error, children }: Props = $props();

  const id = $props.id();
  provideRowErrorId(() => (error ? id : undefined));
</script>

<div {...attrs(field.row)}>
  {@render children()}
  {#if error}
    <span {id} role="alert" {...attrs(field.error, field.rowError)}>
      <Icon name="alert" size={14} />{error}
    </span>
  {/if}
</div>

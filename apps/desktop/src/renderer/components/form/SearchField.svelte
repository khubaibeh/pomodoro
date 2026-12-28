<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import { attrs, field } from "./field.styles.ts";
  import Icon from "../icon/Icon.svelte";

  type Props = {
    label: string;
    value: string;
    placeholder?: string | undefined;
    xstyle?: XStyle | undefined;
  };

  let { label, value = $bindable(), placeholder, xstyle }: Props = $props();
</script>

<span {...attrs(field.wrap, xstyle)}>
  <Icon name="search" size={16} xstyle={field.leadIcon} />
  <input
    type="search"
    aria-label={label}
    {placeholder}
    autocomplete="off"
    bind:value
    {...attrs(field.input, field.withLead)}
  />
</span>

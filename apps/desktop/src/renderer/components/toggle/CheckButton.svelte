<script lang="ts">
  import Check from "./Check.svelte";
  import { attrs, check } from "./check.styles.ts";
  import { common } from "../shared/common.styles.ts";
  import { hoverMarker } from "../list/list.styles.ts";

  type Props = {
    on: boolean;
    label: string;
    onchange: (on: boolean) => void;
  };

  let { on, label, onchange }: Props = $props();
</script>

<button
  type="button"
  aria-label={label}
  aria-pressed={on}
  onclick={() => onchange(!on)}
  {...attrs(hoverMarker, common.pressable, common.focusRing, check.button)}
>
  <Check {on} />
</button>

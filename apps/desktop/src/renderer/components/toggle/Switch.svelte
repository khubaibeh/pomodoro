<script lang="ts">
  import { common } from "../shared/common.styles.ts";
  import { attrs, switchTrack } from "./switch.styles.ts";
  import SwitchTrack from "./SwitchTrack.svelte";

  type Props = {
    on: boolean;
    label: string;
    onchange: (on: boolean) => void;
    disabled?: boolean | undefined;
  };

  let { on, label, onchange, disabled = false }: Props = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={on}
  aria-label={label}
  {disabled}
  onclick={() => onchange(!on)}
  {...attrs(common.pressable, common.focusRing, switchTrack.button)}
>
  <SwitchTrack {on} />
</button>

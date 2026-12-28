<script lang="ts">
  import type { XStyle } from "../shared/common.styles.ts";
  import { common } from "../shared/common.styles.ts";
  import Check from "./Check.svelte";
  import { attrs, step } from "./check.styles.ts";

  type Props = { label: string; done: boolean; ontoggle: () => void; xstyle?: XStyle | undefined };

  let { label, done, ontoggle, xstyle }: Props = $props();
</script>

<button
  type="button"
  aria-pressed={done}
  onclick={ontoggle}
  {...attrs(common.pressable, common.focusRing, step.row, xstyle)}
>
  <Check on={done} size="sm" />
  <span {...attrs(done && step.done)}>{label}</span>
</button>

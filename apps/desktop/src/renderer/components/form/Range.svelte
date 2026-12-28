<script lang="ts">
  import { common } from "../shared/common.styles.ts";
  import { attrs, range } from "./field.styles.ts";

  type Props = {
    label: string;
    value: number;
    oninput?: ((value: number) => void) | undefined;
    onchange: (value: number) => void;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    valueText?: string | undefined;
  };

  let {
    label,
    value,
    oninput,
    onchange,
    min = 0,
    max = 100,
    step = 1,
    valueText,
  }: Props = $props();
</script>

<input
  type="range"
  aria-label={label}
  aria-valuetext={valueText}
  {min}
  {max}
  {step}
  {value}
  oninput={(event) => oninput?.(event.currentTarget.valueAsNumber)}
  onchange={(event) => onchange(event.currentTarget.valueAsNumber)}
  {...attrs(common.focusRing, range.input)}
/>

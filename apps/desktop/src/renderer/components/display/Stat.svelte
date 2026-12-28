<script lang="ts">
  import { attrs, stat } from "./display.styles.ts";

  type Props = {
    value: string;
    label: string;
    unit?: string | undefined;
    size?: "compact" | "md" | "hero" | undefined;
  };

  let { value, label, unit, size = "md" }: Props = $props();
</script>

<div {...attrs(size === "hero" && stat.heroCell)}>
  <div {...attrs(stat.value, size === "compact" && stat.compact, size === "hero" && stat.hero)}>
    {value}{#if unit}<small {...attrs(stat.unit)}>{unit}</small>{/if}
  </div>
  <div {...attrs(stat.label)}>{label}</div>
</div>

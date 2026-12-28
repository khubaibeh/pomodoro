<script lang="ts">
  import { attrs, tag } from "./badge.styles.ts";
  import { projectColor } from "./project-color.ts";

  type Props = { project: string };

  let { project }: Props = $props();
  const color = $derived(projectColor(project));
</script>

<span {...attrs(tag.base)}>
  <span aria-hidden="true" {...attrs(tag.swatch, tag[color])}></span>{project}
</span>

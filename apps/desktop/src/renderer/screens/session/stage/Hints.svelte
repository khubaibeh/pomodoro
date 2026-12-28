<script lang="ts">
  import Kbd from "../../../components/display/Kbd.svelte";
  import { actionLabel } from "../../shell/view.ts";
  import { attrs, stage } from "../session.styles.ts";
</script>

<div {...attrs(stage.hints)}>
  <span {...attrs(stage.hint)}><Kbd label="Space" />{actionLabel()}</span>
  <span {...attrs(stage.hint)}><Kbd label="M" />Mini view</span>
  <span {...attrs(stage.hint)}><Kbd label="N" />New task</span>
</div>

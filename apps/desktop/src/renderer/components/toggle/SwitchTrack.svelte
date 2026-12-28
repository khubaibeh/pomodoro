<script lang="ts">
  import { attrs, switchTrack } from "./switch.styles.ts";

  type Props = { on: boolean };

  let { on }: Props = $props();
</script>

<span aria-hidden="true" {...attrs(switchTrack.track, on && switchTrack.on)}>
  <span {...attrs(switchTrack.knob, on && switchTrack.knobOn)}></span>
</span>

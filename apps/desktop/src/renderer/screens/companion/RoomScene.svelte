<script lang="ts">
  import Companion from "../../components/companion/Companion.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { attrs, scene } from "./room.styles.ts";

  const owns = (id: string): boolean => app.room.owned.some((item) => item.id === id);
</script>

<div aria-hidden="true" {...attrs(scene.stage)}>
  <span {...attrs(scene.window)}></span>
  <span {...attrs(scene.shelf, scene.item, !owns("bookshelf") && scene.locked)}></span>
  <span {...attrs(scene.clock, scene.item, !owns("clock") && scene.locked)}></span>
  <span {...attrs(scene.plant, scene.item, !owns("plant") && scene.locked)}></span>
  <span {...attrs(scene.lamp, scene.item, !owns("lamp") && scene.locked)}></span>
  <Companion pet={app.settings.pet} pose={app.poseIn("greet")} size={168} xstyle={scene.sprite} />
</div>

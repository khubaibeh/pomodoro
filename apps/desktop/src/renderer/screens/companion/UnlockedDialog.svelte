<script lang="ts">
  import type { RoomItem } from "@pomodoro/core/companion";
  import Button from "../../components/button/Button.svelte";
  import Companion from "../../components/companion/Companion.svelte";
  import Dialog from "../../components/overlay/Dialog.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { enter, pop } from "../../components/shared/motion.ts";
  import { app } from "../../state/app.svelte.ts";
  import { router } from "../shell/router.svelte.ts";
  import { attrs, unlocked } from "./room.styles.ts";

  type Props = { item: RoomItem | undefined };

  let { item }: Props = $props();

  const place = (): void => {
    app.celebrate();
    router.go("room");
  };
</script>

<Dialog
  open={item !== undefined}
  label={`New item: ${item?.name ?? ""}`}
  align="center"
  onclose={app.celebrate}
>
  <div {...attrs(unlocked.body)}>
    <span in:pop|global={80} {...attrs(unlocked.sprite)}>
      <Companion pet={app.settings.pet} pose="complete" size={128} />
    </span>
    <div in:enter|global={200} {...attrs(common.overline)}>Stage {item?.stage} reached</div>
    <h2 in:enter|global={260} {...attrs(common.heading, unlocked.title)}>New item: {item?.name}</h2>
    <p in:enter|global={320} {...attrs(unlocked.text)}>
      Your focus time earned it. {app.companion.name} put it in the room.
    </p>
  </div>
  {#snippet footer()}
    <Button label="Later" variant="outline" onclick={app.celebrate} />
    <Button label="Place it" variant="primary" icon="sparkle" onclick={place} />
  {/snippet}
</Dialog>

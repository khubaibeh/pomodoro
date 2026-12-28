<script lang="ts">
  import LiveStatus from "../../components/feedback/LiveStatus.svelte";
  import { app } from "../../state/app.svelte.ts";
  import UnlockedDialog from "../companion/UnlockedDialog.svelte";
  import ConfirmDialog from "../../components/overlay/ConfirmDialog.svelte";
  import { focusStart } from "../session/focus-start.svelte.ts";
  import BlockedScreen from "../setup/BlockedScreen.svelte";
  import Rail from "./chrome/Rail.svelte";
  import { router, screenOf } from "./router.svelte.ts";
  import { attrs, shell } from "./shell.styles.ts";
  import { readShortcut } from "./shortcuts.ts";
  import StorageBanner from "./chrome/StorageBanner.svelte";
  import Topbar from "./chrome/Topbar.svelte";
  import { phaseAnnouncement } from "./view.ts";

  const Screen = $derived(screenOf(router.route));
  const unlocked = $derived(
    app.newItem !== undefined && !app.isRunning && router.route !== "review"
      ? app.newItem
      : undefined,
  );

  const backToFocus = (): void => {
    app.dismissBlocked();
    router.go("timer");
  };

  $effect(() => router.connect());

  $effect(() => app.onShowReview(() => router.go("review")));

  const onkeydown = (event: KeyboardEvent): void => {
    const shortcut = readShortcut(event);
    if (shortcut === undefined) return;
    if (shortcut === "toggle") {
      if (router.route !== "timer") return;
      event.preventDefault();
      focusStart.toggle();
    } else if (shortcut === "mini") {
      app.openMini();
    } else {
      router.go("new-task");
    }
  };
</script>

<svelte:window {onkeydown} />

<LiveStatus text={phaseAnnouncement()} />

<div {...attrs(shell.app)}>
  <Rail />
  <div {...attrs(shell.main)}>
    <Topbar />
    <StorageBanner />
    {#key Screen}
      <main {...attrs(shell.panes)}>
        <Screen />
      </main>
    {/key}
  </div>
</div>

{#if app.blocked}
  <BlockedScreen hit={app.blocked} onclose={backToFocus} />
{/if}
<UnlockedDialog item={app.blocked ? undefined : unlocked} />
<ConfirmDialog
  open={focusStart.asking}
  title="Start without rating?"
  text="Your last session stays in the log without stars or a note."
  icon="sparkle"
  confirmLabel="Start focus"
  cancelLabel="Cancel"
  onconfirm={focusStart.confirm}
  onclose={focusStart.cancel}
/>

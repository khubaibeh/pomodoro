<script lang="ts">
  import type { SessionId } from "@pomodoro/core/model";
  import LiveStatus from "../../components/feedback/LiveStatus.svelte";
  import { app } from "../../state/app.svelte.ts";
  import UnlockedDialog from "../companion/UnlockedDialog.svelte";
  import BlockedScreen from "../setup/BlockedScreen.svelte";
  import Rail from "./Rail.svelte";
  import { router, screenOf } from "./router.svelte.ts";
  import { attrs, shell } from "./shell.styles.ts";
  import { readShortcut } from "./shortcuts.ts";
  import Topbar from "./Topbar.svelte";
  import { phaseAnnouncement } from "./view.ts";

  let announced: SessionId | undefined;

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

  $effect(() => {
    const pending = app.review?.id;
    if (pending !== undefined && pending !== announced) router.go("review");
    else if (pending === undefined && router.route === "review") router.go("timer");
    announced = pending;
  });

  const onkeydown = (event: KeyboardEvent): void => {
    const shortcut = readShortcut(event);
    if (shortcut === undefined) return;
    if (shortcut === "toggle") {
      if (router.route !== "timer") return;
      event.preventDefault();
      app.toggle();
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

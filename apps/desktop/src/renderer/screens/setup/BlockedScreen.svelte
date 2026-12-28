<script lang="ts">
  import type { BlockedCategory, BlockedHit } from "@pomodoro/core/blocking";
  import Button from "../../components/button/Button.svelte";
  import Emblem from "../../components/feedback/Emblem.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { activeElement, releaseFocus } from "../../components/overlay/focus.ts";
  import { dialogOut } from "../../components/shared/motion.ts";
  import { app } from "../../state/app.svelte.ts";
  import { attrs, blocked } from "./setup.styles.ts";

  type Props = { hit: BlockedHit; onclose: () => void };

  let { hit, onclose }: Props = $props();

  const groupNames = {
    social: "social apps",
    shorts: "short videos",
    messages: "messages",
  } as const satisfies Record<BlockedCategory, string>;

  const id = $props.id();
  const titleId = `${id}-title`;

  let dialog = $state<HTMLDialogElement>();
  let trigger: HTMLElement | undefined;

  $effect(() => {
    const node = dialog;
    if (!node) return;
    trigger = activeElement();
    node.showModal();
  });
</script>

<dialog
  bind:this={dialog}
  out:dialogOut|global={false}
  aria-labelledby={titleId}
  onoutroend={(event) => releaseFocus(event.currentTarget, trigger)}
  oncancel={(event) => {
    event.preventDefault();
    onclose();
  }}
  {...attrs(blocked.dialog)}
>
  <div {...attrs(blocked.body)}>
    <Emblem icon="shield" tone="ink" />
    <h1 id={titleId} {...attrs(common.heading, blocked.title)}>{hit.app} is blocked</h1>
    <p {...attrs(blocked.text)}>
      You chose to block {groupNames[hit.category]} until this session ends.
    </p>
    <div {...attrs(blocked.card)}>
      <div {...attrs(common.overline, blocked.overline)}>Focusing on</div>
      <b {...attrs(blocked.task)}>{app.task?.name ?? "Your session"}</b>
      {#if app.isActive}
        <div {...attrs(blocked.left)}>
          <time>{app.clock}</time>
          {app.isCountUp ? "so far" : "left"}
        </div>
      {/if}
    </div>
    <Button label="Back to focus" variant="accent" size="lg" block onclick={onclose} />
  </div>
</dialog>

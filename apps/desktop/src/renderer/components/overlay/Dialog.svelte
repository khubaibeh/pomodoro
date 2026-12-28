<script lang="ts">
  import type { Snippet } from "svelte";
  import { attrs, dialog } from "./dialog.styles.ts";
  import { common } from "../shared/common.styles.ts";
  import IconButton from "../button/IconButton.svelte";
  import { dialogOut } from "../shared/motion.ts";
  import { activeElement, releaseFocus } from "./focus.ts";

  type Props = {
    open: boolean;
    onclose: () => void;
    label: string;
    title?: string | undefined;
    variant?: "dialog" | "sheet" | undefined;
    align?: "start" | "center" | undefined;
    width?: "md" | "wide" | undefined;
    children: Snippet;
    footer?: Snippet | undefined;
  };

  let {
    open,
    onclose,
    label,
    title,
    variant = "dialog",
    align = "start",
    width = "md",
    children,
    footer,
  }: Props = $props();

  let element = $state<HTMLDialogElement>();
  let trigger: HTMLElement | undefined;

  $effect(() => {
    const node = element;
    if (!node || node.open) return;
    trigger = activeElement();
    node.showModal();
    node.querySelector<HTMLElement>("input, textarea, button:not([data-dialog-close])")?.focus();
  });

  const outside = (event: MouseEvent): boolean => {
    if (!element || event.target !== element) return false;
    const box = element.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  };
</script>

{#if open}
  <dialog
    bind:this={element}
    out:dialogOut={variant === "sheet"}
    aria-label={title ?? label}
    onoutroend={(event) => releaseFocus(event.currentTarget, trigger)}
    oncancel={(event) => {
      event.preventDefault();
      onclose();
    }}
    onclick={(event) => {
      if (outside(event)) onclose();
    }}
    {...attrs(
      dialog.base,
      width === "wide" && dialog.wide,
      variant === "sheet" && dialog.sheet,
      align === "center" && dialog.center,
    )}
  >
    {#if variant === "sheet"}<span aria-hidden="true" {...attrs(dialog.handle)}></span>{/if}
    {#if title}
      <div {...attrs(dialog.head)}>
        <h2 {...attrs(common.heading, dialog.title)}>{title}</h2>
        <IconButton
          icon="close"
          label="Close"
          onclick={onclose}
          data-dialog-close
          xstyle={dialog.close}
        />
      </div>
    {/if}
    {@render children()}
    {#if footer}
      <div {...attrs(dialog.foot, align === "center" && dialog.footCenter)}>{@render footer()}</div>
    {/if}
  </dialog>
{/if}

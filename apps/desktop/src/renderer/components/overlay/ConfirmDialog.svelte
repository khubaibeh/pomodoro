<script lang="ts">
  import Button from "../button/Button.svelte";
  import Emblem from "../feedback/Emblem.svelte";
  import type { IconName } from "../icon/icons.ts";
  import { common } from "../shared/common.styles.ts";
  import Dialog from "./Dialog.svelte";
  import { attrs, confirm } from "./dialog.styles.ts";

  type Props = {
    open: boolean;
    title: string;
    text: string;
    icon: IconName;
    confirmLabel: string;
    cancelLabel?: string | undefined;
    onconfirm: () => void;
    onclose: () => void;
  };

  let {
    open,
    title,
    text,
    icon,
    confirmLabel,
    cancelLabel = "Keep it",
    onconfirm,
    onclose,
  }: Props = $props();
</script>

<Dialog {open} label={title} align="center" {onclose}>
  <div {...attrs(confirm.body)}>
    <Emblem {icon} tone="danger" />
    <h2 {...attrs(common.heading, confirm.title)}>{title}</h2>
    <p {...attrs(confirm.text)}>{text}</p>
  </div>
  {#snippet footer()}
    <Button label={cancelLabel} variant="outline" onclick={onclose} />
    <Button label={confirmLabel} variant="danger" onclick={onconfirm} />
  {/snippet}
</Dialog>

<script lang="ts">
  import Button from "../../../components/button/Button.svelte";
  import Dialog from "../../../components/overlay/Dialog.svelte";
  import { router } from "../../shell/router.svelte.ts";
  import TaskPicker from "./TaskPicker.svelte";

  type Props = { open: boolean; onclose: () => void };

  let { open, onclose }: Props = $props();
</script>

<Dialog {open} label="Choose a task" title="Choose a task" {onclose}>
  <TaskPicker onpick={onclose} />
  {#snippet footer()}
    <Button
      label="New task"
      variant="outline"
      icon="add"
      onclick={() => {
        onclose();
        router.go("new-task");
      }}
    />
  {/snippet}
</Dialog>

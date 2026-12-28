<script lang="ts">
  import Button from "../../components/button/Button.svelte";
  import TextField from "../../components/form/TextField.svelte";
  import Dialog from "../../components/overlay/Dialog.svelte";
  import { attrs, side } from "./planning.styles.ts";

  type Props = {
    open: boolean;
    title: string;
    placeholder: string;
    onclose: () => void;
    save: (name: string) => string | undefined;
  };

  let { open, title, placeholder, onclose, save }: Props = $props();

  let name = $state("");
  let error = $state<string>();

  const close = (): void => {
    name = "";
    error = undefined;
    onclose();
  };

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    error = save(name);
    if (error === undefined) close();
  };
</script>

<Dialog {open} label={title} {title} onclose={close}>
  <form novalidate onsubmit={submit} {...attrs(side.form)}>
    <TextField label="Name" name="name" {placeholder} {error} maxlength={120} bind:value={name} />
    <div {...attrs(side.formActions)}>
      <Button label="Add" variant="primary" type="submit" xstyle={side.grow} />
      <Button label="Cancel" variant="outline" onclick={close} xstyle={side.grow} />
    </div>
  </form>
</Dialog>

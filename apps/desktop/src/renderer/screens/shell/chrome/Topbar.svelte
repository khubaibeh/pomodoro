<script lang="ts">
  import Button from "../../../components/button/Button.svelte";
  import { common } from "../../../components/shared/common.styles.ts";
  import Icon from "../../../components/icon/Icon.svelte";
  import IconButton from "../../../components/button/IconButton.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { router, titleOf } from "../router.svelte.ts";
  import { timerLayout } from "../../session/agenda/layout.svelte.ts";
  import { attrs, shell } from "../shell.styles.ts";
</script>

<header {...attrs(shell.topbar)}>
  {#if router.parent}
    <IconButton icon="back" label="Back" size="sm" onclick={router.back} xstyle={shell.back} />
  {/if}
  <nav aria-label="Breadcrumb" {...attrs(shell.crumbs)}>
    {#if router.parent}
      {const parent = $derived(router.parent)}
      <button
        type="button"
        onclick={() => router.go(parent)}
        {...attrs(common.pressable, common.focusRing, shell.crumbLink)}
      >
        {titleOf(parent)}
      </button>
      <Icon name="next" size={14} xstyle={shell.crumbIcon} />
    {/if}
    <b aria-current="page" {...attrs(shell.crumbCurrent)}>{titleOf(router.route)}</b>
  </nav>
  <span {...attrs(common.spacer)}></span>
  {#if router.route === "timer"}
    <Button label="Mini view" variant="ghost" size="sm" icon="mini" onclick={app.openMini} />
    <IconButton
      icon="panel"
      size="sm"
      label={timerLayout.agendaOpen ? "Hide Today panel" : "Show Today panel"}
      aria-pressed={timerLayout.agendaOpen}
      onclick={timerLayout.toggleAgenda}
    />
  {/if}
</header>

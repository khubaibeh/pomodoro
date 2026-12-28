<script lang="ts">
  import type { TaskId } from "@pomodoro/core/model";
  import Icon from "../../../components/icon/Icon.svelte";
  import Item from "../../../components/list/Item.svelte";
  import { item } from "../../../components/list/list.styles.ts";
  import List from "../../../components/list/List.svelte";
  import SearchField from "../../../components/form/SearchField.svelte";
  import Tag from "../../../components/badge/Tag.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { attrs, choose } from "./sheets.styles.ts";

  type Props = { onpick: () => void };

  let { onpick }: Props = $props();

  let query = $state("");

  const matches = $derived(
    app.tasks.filter(
      (task) => !task.done && task.name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  const pick = (id: TaskId): void => {
    app.chooseTask(id);
    onpick();
  };

  const pickFirst = (event: SubmitEvent): void => {
    event.preventDefault();
    const first = matches[0];
    if (first) pick(first.id);
  };
</script>

<form role="search" onsubmit={pickFirst}>
  <SearchField
    label="Search tasks"
    placeholder="Search tasks"
    bind:value={query}
    xstyle={choose.search}
  />
</form>
{#if matches.length > 0}
  <List variant="inset" xstyle={choose.list}>
    {#each matches as task (task.id)}
      {const current = $derived(task.id === app.task?.id)}
      <Item title={task.name} {current} onclick={() => pick(task.id)}>
        {#snippet meta()}
          <Tag project={task.project} /><span {...attrs(item.dot)}>·</span>Due {task.due}
        {/snippet}
        {#snippet trail()}
          {#if current}<Icon name="check" size={18} xstyle={choose.check} />{/if}
        {/snippet}
      </Item>
    {/each}
  </List>
{:else}
  <p {...attrs(choose.empty)}>No matching tasks.</p>
{/if}

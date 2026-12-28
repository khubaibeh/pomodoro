<script lang="ts">
  import type { RoomItem } from "@pomodoro/core/companion";
  import Badge from "../../components/badge/Badge.svelte";
  import { isIconName } from "../../components/icon/icons.ts";
  import Item from "../../components/list/Item.svelte";
  import LeadIcon from "../../components/list/LeadIcon.svelte";
  import List from "../../components/list/List.svelte";
  import { app } from "../../state/app.svelte.ts";
  import { items } from "./room.styles.ts";

  const metaFor = (item: RoomItem): string => {
    const status = app.itemStatus(item);
    if (status === "owned") return "Placed in your room";
    if (status === "next") return `Stage ${item.stage} · ${app.room.toNextStage} points to go`;
    return `Stage ${item.stage}`;
  };
</script>

<List label="Next items">
  {#each app.upcomingItems as entry (entry.id)}
    {const owned = $derived(app.itemStatus(entry) === "owned")}
    <Item title={entry.name}>
      {#snippet lead()}
        <LeadIcon
          name={owned && isIconName(entry.icon) ? entry.icon : "lock"}
          xstyle={owned ? items.owned : items.locked}
        />
      {/snippet}
      {#snippet meta()}{metaFor(entry)}{/snippet}
      {#snippet trail()}
        {#if owned}<Badge label="Owned" tone="success" />{/if}
      {/snippet}
    </Item>
  {/each}
</List>

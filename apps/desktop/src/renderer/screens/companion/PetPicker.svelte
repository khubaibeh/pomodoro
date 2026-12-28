<script lang="ts">
  import Companion from "../../components/companion/Companion.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import { attrs, pets } from "./room.styles.ts";
</script>

<div role="group" aria-label="Companion" {...attrs(pets.grid)}>
  {#each app.roster as entry (entry.id)}
    {const chosen = $derived(app.settings.pet === entry.id)}
    <button
      type="button"
      aria-pressed={chosen}
      onclick={() => app.choosePet(entry.id)}
      {...attrs(common.pressable, common.focusRing, pets.pet, chosen && pets.chosen)}
    >
      <Companion pet={entry.id} pose="idle" size={64} alt="none" />
      {entry.name}
    </button>
  {/each}
</div>

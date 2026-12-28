<script lang="ts">
  import { app } from "../../../state/app.svelte.ts";
  import TimerScreen from "../TimerScreen.svelte";
  import ReviewForm from "./ReviewForm.svelte";
</script>

{#if app.review}
  {#key app.review.id}<ReviewForm session={app.review} />{/key}
{:else}
  <TimerScreen />
{/if}

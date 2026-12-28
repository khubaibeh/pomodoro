<script lang="ts">
  import { ratingWords, starPath, starValues, type StarValue } from "./rating.ts";
  import { attrs, rating } from "./rating.styles.ts";

  type Props = { value: StarValue };

  let { value }: Props = $props();
</script>

{#if value === 0}
  <span {...attrs(rating.none)}>{ratingWords[0]}</span>
{:else}
  <span role="img" aria-label="{value} of 5 stars" {...attrs(rating.read)}>
    {#each starValues as n (n)}
      <span {...attrs(rating.readStar, n <= value && rating.on)}>
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" {...attrs(rating.svg)}>
          <path d={starPath} />
        </svg>
      </span>
    {/each}
  </span>
{/if}

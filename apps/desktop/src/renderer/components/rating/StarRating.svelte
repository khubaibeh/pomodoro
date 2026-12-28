<script lang="ts">
  import { common } from "../shared/common.styles.ts";
  import { ratingWords, starPath, starValues, toStarValue, type StarValue } from "./rating.ts";
  import { attrs, rating } from "./rating.styles.ts";

  type Props = {
    value: StarValue;
    onchange: (value: StarValue) => void;
    size?: "sm" | "md" | "lg" | undefined;
    label?: string | undefined;
  };

  let { value, onchange, size = "sm", label = "Rating" }: Props = $props();

  let hover = $state<StarValue>(0);
  let group = $state<HTMLDivElement>();
  const shown = $derived(hover || value);
  const svgSize = $derived(size === "lg" ? 32 : size === "md" ? 24 : 22);

  const pick = (next: StarValue, event: MouseEvent): void => {
    const pointer = event.detail > 0;
    onchange(pointer && next === value ? 0 : next);
  };

  const step = (next: StarValue): void => {
    onchange(next);
    group
      ?.querySelectorAll<HTMLButtonElement>("[role=radio]")
      .item(Math.max(0, next - 1))
      .focus();
  };

  const onkeydown = (event: KeyboardEvent): void => {
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? -1
          : 0;
    if (delta === 0) return;
    event.preventDefault();
    step(toStarValue(Math.max(1, value + delta)));
  };
</script>

<div role="radiogroup" aria-label={label} {...attrs(rating.root, size === "lg" && rating.large)}>
  <div
    bind:this={group}
    role="presentation"
    onmouseleave={() => (hover = 0)}
    {onkeydown}
    {...attrs(rating.stars)}
  >
    {#each starValues as n (n)}
      <button
        type="button"
        role="radio"
        aria-checked={n === value}
        aria-label="{n} of 5"
        tabindex={n === Math.max(1, value) ? 0 : -1}
        onclick={(event) => pick(n, event)}
        onmouseenter={() => (hover = n)}
        {...attrs(
          common.pressable,
          common.focusRing,
          rating.star,
          size === "md" && rating.starMd,
          size === "lg" && rating.starLg,
          n <= shown && rating.on,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          width={svgSize}
          height={svgSize}
          aria-hidden="true"
          {...attrs(rating.svg)}
        >
          <path d={starPath} />
        </svg>
      </button>
    {/each}
  </div>
  <span {...attrs(rating.label, size === "lg" && rating.labelLarge)}>
    {ratingWords[value]}
  </span>
</div>

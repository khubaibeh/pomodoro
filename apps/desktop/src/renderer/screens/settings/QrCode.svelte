<script lang="ts">
  import { attrs, pair } from "./settings.styles.ts";

  const size = 21;
  const corners: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [14, 0],
    [0, 14],
  ];

  const finder = (x: number, y: number): boolean | undefined => {
    for (const [ox, oy] of corners) {
      const dx = x - ox;
      const dy = y - oy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7)
        return (
          dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
        );
      if (dx >= -1 && dx < 8 && dy >= -1 && dy < 8) return false;
    }
    return undefined;
  };

  const cells = Array.from({ length: size * size }, (_, index) => {
    const x = index % size;
    const y = Math.floor(index / size);
    return finder(x, y) ?? (x * 7 + y * 13 + x * y * 3) % 5 < 2;
  });
</script>

<div role="img" aria-label="Pairing code" {...attrs(pair.qr)}>
  {#each cells as on, index (index)}
    <i {...attrs(on && pair.cell)}></i>
  {/each}
</div>

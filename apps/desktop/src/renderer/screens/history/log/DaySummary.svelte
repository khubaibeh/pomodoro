<script lang="ts">
  import { formatDuration, formatRating } from "@pomodoro/core/format";
  import { averageRating, sumMs } from "@pomodoro/core/history";
  import type { SessionRecord } from "@pomodoro/core/model";
  import Button from "../../../components/button/Button.svelte";
  import Stat from "../../../components/display/Stat.svelte";
  import Stats from "../../../components/display/Stats.svelte";
  import Section from "../../../components/layout/Section.svelte";
  import StarRating from "../../../components/rating/StarRating.svelte";
  import { toStarValue } from "../../../components/rating/rating.ts";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { router } from "../../shell/router.svelte.ts";
  import { attrs, side } from "./log.styles.ts";

  type Props = { items: ReadonlyArray<SessionRecord>; day: number };

  let { items, day }: Props = $props();

  const manual = $derived(sumMs(items.filter((row) => row.status === "Manual")));
  const average = $derived(averageRating(items));
  const rating = $derived(app.dailyRating(day));

  const rate = (value: number): void => {
    const picked = value === 0 ? rating : value;
    if (picked !== undefined) app.rateDay(day, picked);
  };
</script>

<div {...attrs(side.hero)}>
  <Stat value={formatDuration(sumMs(items))} label="Tracked time" size="hero" />
</div>
<Stats>
  <Stat
    value={String(items.filter((row) => row.status === "Completed").length)}
    label="Completed"
  />
  <Stat value={formatDuration(manual)} label="Manual" />
  <Stat value={formatRating(average)} label="Avg rating" />
</Stats>
<Section title="How did the day go?" space="sm">
  <StarRating value={toStarValue(rating ?? 0)} onchange={rate} size="md" label="Rate the day" />
  <p {...attrs(common.caption, side.ratingNote)}>Rate the whole day apart from single sessions.</p>
</Section>
<Section space="sm">
  <Button
    label="Open reports"
    variant="outline"
    icon="reports"
    block
    onclick={() => router.go("week")}
  />
</Section>

<script lang="ts">
  import { startOfDay } from "@pomodoro/core/history";
  import { Result } from "effect";
  import Button from "../../components/button/Button.svelte";
  import Page from "../../components/layout/Page.svelte";
  import { layout } from "../../components/layout/layout.styles.ts";
  import Item from "../../components/list/Item.svelte";
  import List from "../../components/list/List.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import Check from "../../components/toggle/Check.svelte";
  import { app } from "../../state/app.svelte.ts";
  import NameDialog from "./NameDialog.svelte";
  import { attrs, habits } from "./planning.styles.ts";

  let adding = $state(false);

  const dayName = (index: number): string =>
    new Date(startOfDay(app.today, index - 6)).toLocaleDateString("en-GB", { weekday: "long" });

  const save = (name: string): string | undefined => {
    const result = app.addHabit(name);
    return Result.isFailure(result) ? result.failure.message : undefined;
  };
</script>

<Page title="Habits" width="narrow">
  <p {...attrs(layout.sub, habits.intro)}>
    Small daily routines. Check them off as you go. They never break a streak.
  </p>
  {#if app.habits.length > 0}
    <List variant="cards" label="Habits">
      {#each app.habits as habit (habit.id)}
        {const week = $derived(app.habitWeek(habit))}
        {const on = $derived(week[6] ?? false)}
        {const streak = $derived(app.habitStreak(habit))}
        <Item title={habit.name} switchOn={on} onclick={() => app.toggleHabit(habit.id)}>
          {#snippet lead()}<Check {on} />{/snippet}
          {#snippet meta()}
            {streak} day streak
            <span {...attrs(common.srOnly)}>
              , done on {week.filter(Boolean).length} of the last 7 days
            </span>
          {/snippet}
          {#snippet trail()}
            <span aria-hidden="true" {...attrs(habits.week)}>
              {#each week as done, index (index)}
                <i
                  title={dayName(index)}
                  {...attrs(habits.dot, done && habits.dotOn, index === 6 && habits.dotToday)}
                ></i>
              {/each}
            </span>
          {/snippet}
        </Item>
      {/each}
    </List>
  {/if}
  <Button
    label="Add habit"
    variant="ghost"
    icon="add"
    xstyle={habits.add}
    onclick={() => (adding = true)}
  />
  <NameDialog
    open={adding}
    title="Add a habit"
    placeholder="e.g. Stretch after lunch"
    onclose={() => (adding = false)}
    {save}
  />
</Page>

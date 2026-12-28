<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import { modeTraits } from "@pomodoro/core/modes";
  import { type SessionRecord, maxNote } from "@pomodoro/core/model";
  import Button from "../../../components/button/Button.svelte";
  import { common } from "../../../components/shared/common.styles.ts";
  import Companion from "../../../components/companion/Companion.svelte";
  import Notice from "../../../components/feedback/Notice.svelte";
  import { toStarValue, type StarValue } from "../../../components/rating/rating.ts";
  import StarRating from "../../../components/rating/StarRating.svelte";
  import { Draft } from "../../../components/form/draft.svelte.ts";
  import DraftNotice from "../../../components/form/DraftNotice.svelte";
  import TextField from "../../../components/form/TextField.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import Page from "../../../components/layout/Page.svelte";
  import MetaLine from "../../../components/display/MetaLine.svelte";
  import { stamp } from "../../shell/view.ts";
  import { attrs, review } from "./review.styles.ts";

  type Props = { session: SessionRecord };

  let { session }: Props = $props();

  const stars = new Draft<StarValue>(() => toStarValue(session.stars));
  const note = new Draft(() => session.note);
  const stale = $derived(stars.stale || note.stale);

  const reload = (): void => {
    stars.reset();
    note.reset();
  };

  const early = $derived(session.status === "Ended early");
  const task = $derived(app.taskById(session.taskId));
  const rounds = $derived(session.mode !== null && modeTraits[session.mode].breakAfter);
  const amount = $derived(
    early
      ? `${formatDuration(session.ms)} of ${formatDuration(session.planned)} planned`
      : `${formatDuration(session.ms)} of focus`,
  );

  const save = (event: SubmitEvent): void => {
    event.preventDefault();
    const takeBreak = rounds;
    app.saveReview(stars.value, note.value);
    if (takeBreak) app.startBreak();
  };
</script>

{#snippet amountPart()}{amount}{/snippet}
{#snippet timePart()}{stamp(session.start)} – {stamp(session.end)}{/snippet}

<Page align="center">
  <div {...attrs(review.root)}>
    <Companion pet={app.settings.pet} pose="complete" size={112} xstyle={review.sprite} />
    <div {...attrs(common.overline)}>{early ? "Ended early" : "Session complete"}</div>
    <h1 {...attrs(common.heading, review.title)}>{task?.name ?? "Untitled session"}</h1>
    <MetaLine parts={[amountPart, timePart]} xstyle={review.meta} />
    <div {...attrs(review.rating)}>
      <StarRating
        value={stars.value}
        onchange={(value) => (stars.value = value)}
        size="lg"
        label="Rate this session"
      />
    </div>
    <form onsubmit={save} novalidate {...attrs(review.form)}>
      <TextField
        label={early ? "What got in the way?" : "What did you get done?"}
        name="note"
        rows={3}
        optional
        maxlength={maxNote}
        placeholder={early ? "A quick note helps you plan the next one" : "One line for your log"}
        bind:value={note.value}
      />
      {#if stale}<DraftNotice onreload={reload} />{/if}
      <div {...attrs(review.actions)}>
        {#if rounds}
          <Button
            label="Save and start break"
            variant="primary"
            type="submit"
            xstyle={review.action}
          />
          <Button
            label="Skip break"
            variant="outline"
            xstyle={review.action}
            onclick={() => app.saveReview(stars.value, note.value)}
          />
        {:else}
          <Button label="Save to log" variant="primary" type="submit" xstyle={review.action} />
        {/if}
      </div>
    </form>
    {#if session.fast}
      <Notice text="Demo speed was on, so this session ran 60× faster." xstyle={review.notice} />
    {/if}
  </div>
</Page>

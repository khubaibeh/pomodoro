<script lang="ts">
  import { formatDuration } from "@pomodoro/core/format";
  import { clockTime } from "@pomodoro/core/history";
  import { type SessionRecord, maxNote } from "@pomodoro/core/model";
  import StatusBadge from "../../../components/badge/StatusBadge.svelte";
  import Tag from "../../../components/badge/Tag.svelte";
  import Button from "../../../components/button/Button.svelte";
  import KV from "../../../components/display/KV.svelte";
  import { Draft } from "../../../components/form/draft.svelte.ts";
  import DraftNotice from "../../../components/form/DraftNotice.svelte";
  import TextField from "../../../components/form/TextField.svelte";
  import Section from "../../../components/layout/Section.svelte";
  import ConfirmDialog from "../../../components/overlay/ConfirmDialog.svelte";
  import StarRating from "../../../components/rating/StarRating.svelte";
  import { toStarValue } from "../../../components/rating/rating.ts";
  import { common } from "../../../components/shared/common.styles.ts";
  import { app } from "../../../state/app.svelte.ts";
  import { taskName } from "../format.ts";
  import { logView } from "../selection.svelte.ts";
  import { attrs, side } from "./log.styles.ts";

  type Props = { session: SessionRecord };

  let { session }: Props = $props();

  const note = new Draft(() => session.note);
  let confirming = $state(false);

  const task = $derived(app.taskById(session.taskId));

  const saveNote = (event: SubmitEvent): void => {
    event.preventDefault();
    app.setRecordDetails(session.id, session.stars, note.value);
    logView.close();
  };

  const remove = (): void => {
    confirming = false;
    app.deleteRecord(session.id);
    logView.deleted();
  };
</script>

<div {...attrs(side.badges)}>
  {#if task}<Tag project={task.project} />{/if}
  <StatusBadge status={session.status} />
</div>
<div {...attrs(side.facts)}>
  <KV label="Start" value={clockTime(session.start)} />
  <KV label="End" value={clockTime(session.end)} />
  <KV label="Focus time" value={formatDuration(session.ms)} />
  {#if session.planned > 0}<KV label="Planned" value={formatDuration(session.planned)} />{/if}
</div>
<Section title="Rating" space="sm">
  <StarRating
    value={toStarValue(session.stars)}
    onchange={(value) => app.setRecordDetails(session.id, value, session.note)}
    size="md"
    label="Rate this session"
  />
</Section>
<Section space="sm">
  <form novalidate onsubmit={saveNote} {...attrs(side.form)}>
    <TextField
      label="Note"
      name="note"
      rows={3}
      maxlength={maxNote}
      placeholder="Add a note"
      bind:value={note.value}
    />
    {#if note.stale}<DraftNotice onreload={note.reset} />{/if}
    <div {...attrs(side.actions)}>
      <Button label="Save note" variant="outline" type="submit" xstyle={side.grow} />
    </div>
  </form>
</Section>
<div {...attrs(side.tools)}>
  <Button label="Edit time" variant="ghost" size="sm" icon="pencil" onclick={logView.edit} />
  <span {...attrs(common.spacer)}></span>
  <Button
    label="Delete"
    variant="dangerGhost"
    size="sm"
    icon="trash"
    onclick={() => (confirming = true)}
  />
</div>
<ConfirmDialog
  open={confirming}
  title="Delete this session?"
  text="{formatDuration(session.ms)} on {taskName(
    session,
  )} will leave your log, reports and room points. You can’t undo this."
  icon="trash"
  confirmLabel="Delete session"
  onconfirm={remove}
  onclose={() => (confirming = false)}
/>

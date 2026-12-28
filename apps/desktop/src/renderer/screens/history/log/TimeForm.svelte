<script lang="ts">
  import { untrack } from "svelte";
  import { formatDuration } from "@pomodoro/core/format";
  import { type TimeEntryField, clockTime, startOfDay } from "@pomodoro/core/history";
  import { type SessionRecord, maxNote, minute } from "@pomodoro/core/model";
  import { Result } from "effect";
  import Button from "../../../components/button/Button.svelte";
  import Notice from "../../../components/feedback/Notice.svelte";
  import FieldRow from "../../../components/form/FieldRow.svelte";
  import { Draft } from "../../../components/form/draft.svelte.ts";
  import DraftNotice from "../../../components/form/DraftNotice.svelte";
  import TextField from "../../../components/form/TextField.svelte";
  import { app } from "../../../state/app.svelte.ts";
  import { taskName } from "../format.ts";
  import { logView } from "../selection.svelte.ts";
  import { attrs, side } from "./log.styles.ts";

  type Props = { session: SessionRecord | undefined; day: number };

  let { session, day }: Props = $props();

  const pad = (value: number): string => String(value).padStart(2, "0");

  const isoDate = (at: number): string => {
    const date = new Date(at);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  const fresh = untrack(() => {
    const end = day === 0 ? app.now : startOfDay(app.today, day) + 17 * 60 * minute;
    return { name: "", end, start: end - 30 * minute, note: "" };
  });
  const source = $derived(
    session
      ? { name: taskName(session), end: session.end, start: session.start, note: session.note }
      : fresh,
  );

  const name = new Draft(() => source.name);
  const date = new Draft(() => isoDate(source.end));
  const start = new Draft(() => clockTime(source.start));
  const end = new Draft(() => clockTime(source.end));
  const note = new Draft(() => source.note);
  const drafts = [name, date, start, end, note];
  const stale = $derived(drafts.some((draft) => draft.stale));

  const reload = (): void => {
    for (const draft of drafts) draft.reset();
  };

  let failed = $state.raw<{ readonly field: TimeEntryField; readonly message: string }>();

  const minutesOf = (clock: string): number | undefined => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock);
    return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
  };

  const length = $derived.by(() => {
    const from = minutesOf(start.value);
    const to = minutesOf(end.value);
    if (from === undefined || to === undefined) return undefined;
    return (((to - from) % (24 * 60)) + 24 * 60) % (24 * 60);
  });

  const summary = $derived(
    `${length === undefined ? "This time" : formatDuration(length * minute)} will be added to ${
      session ? "this entry" : "the log"
    }. Manual time counts toward totals, not completed sessions.`,
  );

  const errorFor = (field: TimeEntryField): string | undefined =>
    failed?.field === field ? failed.message : undefined;

  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const entry = {
      taskName: name.value,
      date: date.value,
      start: start.value,
      end: end.value,
      note: note.value,
    };
    const result = session ? app.editRecord(session.id, entry) : app.addManualTime(entry);
    if (Result.isFailure(result)) {
      failed = result.failure;
      return;
    }
    logView.saved(result.success);
  };
</script>

<form novalidate onsubmit={submit} {...attrs(side.form)}>
  <TextField
    label="Task"
    name="name"
    placeholder="What did you work on?"
    maxlength={120}
    error={errorFor("name")}
    bind:value={name.value}
  />
  <TextField
    label="Date"
    name="date"
    placeholder="YYYY-MM-DD"
    error={errorFor("date")}
    bind:value={date.value}
  />
  <FieldRow error={errorFor("start") ?? errorFor("end")}>
    <TextField
      label="Start"
      name="start"
      placeholder="HH:MM"
      invalid={errorFor("start") !== undefined}
      bind:value={start.value}
    />
    <TextField
      label="End"
      name="end"
      placeholder="HH:MM"
      invalid={errorFor("end") !== undefined}
      bind:value={end.value}
    />
  </FieldRow>
  <Notice icon="clock" text={summary} />
  <TextField
    label="Note"
    name="note"
    rows={2}
    optional
    maxlength={maxNote}
    bind:value={note.value}
  />
  {#if stale}<DraftNotice onreload={reload} />{/if}
  <div {...attrs(side.actions)}>
    <Button
      label={session ? "Save changes" : "Add to log"}
      variant="primary"
      type="submit"
      xstyle={side.grow}
    />
    <Button label="Cancel" variant="outline" xstyle={side.grow} onclick={logView.close} />
  </div>
</form>

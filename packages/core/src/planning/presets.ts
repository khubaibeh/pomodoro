import { Option, Result } from "effect";
import { type AppState, type Preset, Minutes, Name, PresetId, Rounds } from "../model/model.ts";
import type { FieldError } from "../history/history.ts";
import { type Env, isActive } from "../timer/timer.ts";

export interface PresetDraft {
  readonly name: string;
  readonly work: number;
  readonly rest: number;
  readonly long: number;
  readonly every: number;
  readonly auto: boolean;
}

export type PresetField = "name" | "work" | "rest" | "long" | "every";

const minutesError = "Use 1 to 180 minutes.";

export const parsePresetDraft = (
  draft: PresetDraft,
): Result.Result<Omit<Preset, "id">, FieldError<PresetField>> => {
  const name = Name.makeOption(draft.name.trim());
  if (Option.isNone(name))
    return Result.fail({ field: "name", message: "Give the preset a name." });
  const work = Minutes.makeOption(draft.work);
  if (Option.isNone(work)) return Result.fail({ field: "work", message: minutesError });
  const rest = Minutes.makeOption(draft.rest);
  if (Option.isNone(rest)) return Result.fail({ field: "rest", message: minutesError });
  const long = Minutes.makeOption(draft.long);
  if (Option.isNone(long)) return Result.fail({ field: "long", message: minutesError });
  const every = Rounds.makeOption(draft.every);
  if (Option.isNone(every)) return Result.fail({ field: "every", message: "Use 2 to 12 rounds." });
  return Result.succeed({
    name: name.value,
    work: work.value,
    rest: rest.value,
    long: long.value,
    every: every.value,
    auto: draft.auto,
  });
};

export const addPreset = (state: AppState, env: Env, draft: PresetDraft) =>
  Result.map(parsePresetDraft(draft), (fields) => {
    const preset: Preset = { id: PresetId.make(env.newId()), ...fields };
    return {
      id: preset.id,
      state: {
        ...state,
        presets: [...state.presets, preset] as const,
        presetId: isActive(state) ? state.presetId : preset.id,
        round: isActive(state) ? state.round : 0,
      },
    };
  });

export const updatePreset = (state: AppState, id: PresetId, draft: PresetDraft) =>
  Result.map(parsePresetDraft(draft), (fields) => {
    const [first, ...rest] = state.presets.map((preset) =>
      preset.id === id ? { ...preset, ...fields } : preset,
    );
    return first ? { ...state, presets: [first, ...rest] as const } : state;
  });

export const deletePreset = (state: AppState, id: PresetId): AppState => {
  const [first, ...rest] = state.presets.filter((preset) => preset.id !== id);
  if (!first || (isActive(state) && state.presetId === id)) return state;
  return {
    ...state,
    presets: [first, ...rest],
    presetId: state.presetId === id ? first.id : state.presetId,
    round: state.presetId === id ? 0 : state.round,
  };
};

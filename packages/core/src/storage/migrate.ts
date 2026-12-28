import { Option, Result, Schema } from "effect";
import { earnedPoints, roomStage } from "../companion/companion.ts";
import {
  type AppState,
  Millis,
  SessionStatus,
  parseAppState,
  stateVersion,
} from "../model/model.ts";

export type StateIssue =
  | { readonly kind: "unreadable" }
  | { readonly kind: "newer"; readonly version: number };

type JsonObject = { readonly [key: string]: unknown };

type Step = (state: JsonObject) => Option.Option<JsonObject>;

const parseObject = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

const parseJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

const parseVersion = Schema.decodeUnknownOption(
  Schema.Struct({
    version: Schema.optional(Schema.Int.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(1)))),
  }),
);

const parsePoints = Schema.decodeUnknownOption(
  Schema.Struct({
    log: Schema.Array(Schema.Struct({ status: SessionStatus, ms: Millis })),
    tasks: Schema.Array(Schema.Struct({ done: Schema.Boolean })),
  }),
);

const toVersion2: Step = (state) =>
  Option.flatMap(parseObject(state["settings"]), (settings) =>
    Option.map(parsePoints(state), (points) => ({
      ...state,
      version: 2,
      settings: { soundFocusOnly: true, ...settings },
      celebratedStage: roomStage(earnedPoints(points)),
    })),
  );

const parseVersion2 = Schema.decodeUnknownOption(
  Schema.Struct({
    timer: Schema.Record(Schema.String, Schema.Unknown),
    review: Schema.optional(Schema.NullOr(Schema.String)),
    notice: Schema.optional(Schema.NullOr(Schema.String)),
    presets: Schema.Array(
      Schema.Struct({
        id: Schema.String,
        work: Schema.Finite,
        rest: Schema.Finite,
        long: Schema.Finite,
        every: Schema.Finite,
        auto: Schema.Boolean,
      }),
    ),
    presetId: Schema.String,
  }),
);

const toVersion3: Step = (state) =>
  Option.flatMap(parseVersion2(state), (old) => {
    const preset = old.presets.find((item) => item.id === old.presetId) ?? old.presets[0];
    if (preset === undefined) return Option.none();
    const { review: _review, notice: _notice, ...rest } = state;
    const plan = {
      work: preset.work,
      rest: preset.rest,
      long: preset.long,
      every: preset.every,
      auto: preset.auto,
    };
    const tag = old.timer["_tag"];
    const timer =
      tag === "Running" || tag === "Paused"
        ? { ...old.timer, plan }
        : tag !== "Idle"
          ? old.timer
          : typeof old.review === "string"
            ? { _tag: "AwaitingReview", id: old.review }
            : old.notice === "BreakOver"
              ? { _tag: "BreakOver" }
              : { _tag: "Ready" };
    return Option.some({ ...rest, version: 3, timer });
  });

export const migrations: ReadonlyArray<Step> = [toVersion2, toVersion3];

const unreadable: StateIssue = { kind: "unreadable" };

export const migrateAppState = (raw: unknown): Result.Result<AppState, StateIssue> => {
  const object = parseObject(raw);
  const versioned = parseVersion(raw);
  if (Option.isNone(object) || Option.isNone(versioned)) return Result.fail(unreadable);
  const version = versioned.value.version ?? 1;
  if (version > stateVersion) return Result.fail({ kind: "newer", version });
  const upgraded = migrations
    .slice(version - 1)
    .reduce<Option.Option<JsonObject>>((current, step) => Option.flatMap(current, step), object);
  return Option.match(Option.flatMap(upgraded, parseAppState), {
    onNone: () => Result.fail(unreadable),
    onSome: (state) => Result.succeed(state),
  });
};

export const readAppStateJson = (text: string): Result.Result<AppState, StateIssue> =>
  Option.match(parseJson(text), {
    onNone: () => Result.fail(unreadable),
    onSome: migrateAppState,
  });

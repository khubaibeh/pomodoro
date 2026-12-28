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

export const migrations: ReadonlyArray<Step> = [toVersion2];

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

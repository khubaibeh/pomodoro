import type { BlockedHit } from "@pomodoro/core/blocking";
import { frozenClock } from "@pomodoro/core/clock";
import type { Envelope } from "@pomodoro/core/intent";
import {
  Cause,
  Clock,
  Context,
  Effect,
  Layer,
  Logger,
  LogLevel,
  Queue,
  References,
  Schema,
  Stream,
} from "effect";
import type {
  CompanionApi,
  ShellCommand,
  ShellNotice,
  Snapshot,
  Unsubscribe,
} from "../../preload/api.ts";
import type { SoundPort } from "../audio/sound.ts";

export class IpcError extends Schema.TaggedError<IpcError, { readonly brand: unique symbol }>()(
  "IpcError",
  {
    call: Schema.String,
    cause: Schema.Defect(),
  },
) {}

export interface CompanionClient {
  readonly snapshot: Effect.Effect<Snapshot, IpcError>;
  readonly openAtLogin: Effect.Effect<boolean, IpcError>;
  readonly setOpenAtLogin: (on: boolean) => Effect.Effect<boolean, IpcError>;
  readonly saveCsv: (text: string) => Effect.Effect<boolean, IpcError>;
  readonly send: (envelope: Envelope) => Effect.Effect<void>;
  readonly notify: (notice: ShellNotice) => Effect.Effect<void>;
  readonly openMini: Effect.Effect<void>;
  readonly closeMini: Effect.Effect<void>;
  readonly showReview: Effect.Effect<void>;
  readonly setAlwaysOnTop: (onTop: boolean) => Effect.Effect<void>;
  readonly clearData: Effect.Effect<void>;
  readonly changes: Stream.Stream<Snapshot>;
  readonly commands: Stream.Stream<ShellCommand>;
  readonly blocked: Stream.Stream<BlockedHit>;
}

export class Companion extends Context.Service<Companion, CompanionClient>()(
  "renderer/Companion",
) {}

export class Sound extends Context.Service<Sound, SoundPort>()("renderer/Sound") {}

export type RendererServices = Companion | Sound;

const call = <A>(name: string, run: () => Promise<A>) =>
  Effect.tryPromise({ try: run, catch: (cause) => new IpcError({ call: name, cause }) });

const listen = <A>(subscribe: (listener: (value: A) => void) => Unsubscribe) =>
  Stream.callback<A>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => subscribe((value) => Queue.offerUnsafe(queue, value))),
      (unsubscribe) => Effect.sync(unsubscribe),
    ),
  );

const clientOf = (api: CompanionApi): CompanionClient => ({
  snapshot: call("loadSnapshot", api.loadSnapshot),
  openAtLogin: call("getOpenAtLogin", api.getOpenAtLogin),
  setOpenAtLogin: (on) => call("setOpenAtLogin", () => api.setOpenAtLogin(on)),
  saveCsv: (text) => call("saveCsv", () => api.saveCsv(text)),
  send: (envelope) => Effect.sync(() => api.send(envelope)),
  notify: (notice) => Effect.sync(() => api.notify(notice)),
  openMini: Effect.sync(api.openMini),
  closeMini: Effect.sync(api.closeMini),
  showReview: Effect.sync(api.showReview),
  setAlwaysOnTop: (onTop) => Effect.sync(() => api.setAlwaysOnTop(onTop)),
  clearData: Effect.sync(api.clearData),
  changes: listen(api.onStateChange),
  commands: listen(api.onCommand),
  blocked: listen(api.onBlocked),
});

const textOf = (message: unknown) =>
  Array.isArray(message) ? message.map(String).join(" ") : String(message);

const isForwarded = (level: LogLevel.LogLevel): level is "Warn" | "Error" | "Fatal" =>
  level === "Warn" || level === "Error" || level === "Fatal";

const forwardLogger = (api: CompanionApi) =>
  Logger.make((options) => {
    const level = options.logLevel;
    if (!isForwarded(level)) return;
    const annotations = options.fiber.getRef(References.CurrentLogAnnotations);
    const cause = options.cause.reasons.length === 0 ? "" : `\n${Cause.pretty(options.cause)}`;
    api.log({
      level,
      message: `${textOf(options.message)}${cause}`,
      annotations: Object.fromEntries(
        Object.entries(annotations).map(([key, value]) => [key, String(value)]),
      ),
    });
  });

const clockLayer = (fixedNow: number | undefined) =>
  fixedNow === undefined
    ? Layer.empty
    : Layer.effect(
        Clock.Clock,
        Effect.clockWith((clock) => Effect.succeed(frozenClock(clock, fixedNow))),
      );

export const rendererLayer = (api: CompanionApi, sound: SoundPort) =>
  Layer.mergeAll(
    Layer.succeed(Companion, clientOf(api)),
    Layer.succeed(Sound, sound),
    Logger.layer([forwardLogger(api)], { mergeWithExisting: true }),
    clockLayer(api.fixedNow),
  );

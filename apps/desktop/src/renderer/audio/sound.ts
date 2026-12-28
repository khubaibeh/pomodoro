import type { SoundMix } from "@pomodoro/core/model";
import { Context, Effect, FiberHandle, Layer, Option, Ref, Schema, Scope } from "effect";
import { playChime } from "./chime.ts";
import { type Graph, makeGraph } from "./noise.ts";

export type SoundChannel = keyof SoundMix;

export interface Solo {
  readonly channel: SoundChannel;
  readonly volume: number;
}

export interface SoundScene {
  readonly playing: boolean;
  readonly mix: SoundMix;
  readonly solo: Solo | undefined;
}

export interface SoundPort {
  readonly sync: (scene: SoundScene) => Effect.Effect<void>;
  readonly chime: Effect.Effect<void>;
}

class AudioError extends Schema.TaggedError<AudioError, { readonly brand: unique symbol }>()(
  "AudioError",
  {
    call: Schema.String,
    cause: Schema.Defect(),
  },
) {}

const fadeSeconds = 0.6;
const idleMs = 3000;
const soloFloor = 30;
const channels: ReadonlyArray<SoundChannel> = ["rain", "cafe", "brown"];

const silentScene: SoundScene = {
  playing: false,
  mix: { rain: 0, cafe: 0, brown: 0 },
  solo: undefined,
};

const sameScene = (left: SoundScene, right: SoundScene) =>
  left.playing === right.playing &&
  left.solo?.channel === right.solo?.channel &&
  left.solo?.volume === right.solo?.volume &&
  channels.every((channel) => left.mix[channel] === right.mix[channel]);

const loudness = (volume: number) => (Math.min(100, Math.max(0, volume)) / 100) ** 2;

const target = (scene: SoundScene, channel: SoundChannel) => {
  if (scene.solo)
    return scene.solo.channel === channel ? loudness(Math.max(soloFloor, scene.solo.volume)) : 0;
  return scene.playing ? loudness(scene.mix[channel]) : 0;
};

const audioCall = (call: string, run: () => Promise<void>) =>
  Effect.tryPromise({ try: run, catch: (cause) => new AudioError({ call, cause }) }).pipe(
    Effect.catchTag("AudioError", (error) =>
      Effect.logWarning("An audio call failed", error).pipe(Effect.annotateLogs({ call })),
    ),
  );

const make = Effect.gen(function* () {
  const scope = yield* Scope.Scope;
  const graph = yield* Ref.make(Option.none<Graph>());
  const scene = yield* Ref.make(silentScene);
  const idle = yield* FiberHandle.make<void>();

  const open = Effect.acquireRelease(Effect.sync(makeGraph), (made) =>
    audioCall("close", () => made.context.close()),
  ).pipe(
    Effect.tap((made) => Ref.set(graph, Option.some(made))),
    Effect.provideService(Scope.Scope, scope),
  );

  const ensure = Effect.gen(function* () {
    const current = Option.getOrUndefined(yield* Ref.get(graph)) ?? (yield* open);
    if (current.context.state === "suspended")
      yield* Effect.forkIn(
        audioCall("resume", () => current.context.resume()),
        scope,
      );
    return current;
  });

  const apply = Effect.gen(function* () {
    const wanted = yield* Ref.get(scene);
    const audible = channels.some((channel) => target(wanted, channel) > 0);
    const existing = yield* Ref.get(graph);
    if (Option.isNone(existing) && !audible) return;
    const current = audible ? yield* ensure : Option.getOrUndefined(existing);
    if (!current) return;
    for (const channel of channels) {
      const { gain, level } = current.channels[channel];
      gain.gain.setTargetAtTime(
        target(wanted, channel) * level,
        current.context.currentTime,
        fadeSeconds / 3,
      );
    }
    if (audible) yield* FiberHandle.clear(idle);
    else
      yield* FiberHandle.run(
        idle,
        Effect.sleep(idleMs).pipe(
          Effect.andThen(audioCall("suspend", () => current.context.suspend())),
        ),
      );
  });

  const port: SoundPort = {
    sync: (next) =>
      Effect.gen(function* () {
        if (sameScene(yield* Ref.get(scene), next)) return;
        yield* Ref.set(scene, next);
        yield* apply;
      }),
    chime: Effect.gen(function* () {
      playChime((yield* ensure).context);
      yield* apply;
    }),
  };
  return port;
});

export class Sound extends Context.Service<Sound, SoundPort>()("renderer/Sound") {
  static readonly layer = Layer.effect(Sound, make);

  static readonly silent = Layer.succeed(Sound, { sync: () => Effect.void, chime: Effect.void });
}

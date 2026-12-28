import type { SoundMix } from "@pomodoro/core/model";
import { playChime } from "./chime.ts";
import { type Graph, makeGraph } from "./noise.ts";

export type SoundChannel = keyof SoundMix;

export interface SoundScene {
  readonly playing: boolean;
  readonly mix: SoundMix;
}

export interface SoundPort {
  readonly sync: (scene: SoundScene) => void;
  readonly preview: (channel: SoundChannel, volume: number) => void;
  readonly chime: () => void;
  readonly dispose: () => void;
}

const fadeSeconds = 0.6;
const previewMs = 2500;
const idleMs = 3000;
const channels: ReadonlyArray<SoundChannel> = ["rain", "cafe", "brown"];

const sameScene = (left: SoundScene, right: SoundScene) =>
  left.playing === right.playing &&
  channels.every((channel) => left.mix[channel] === right.mix[channel]);

const loudness = (volume: number) => (Math.min(100, Math.max(0, volume)) / 100) ** 2;

export const makeSoundEngine = (): SoundPort => {
  let graph: Graph | undefined;
  let scene: SoundScene = { playing: false, mix: { rain: 0, cafe: 0, brown: 0 } };
  let previewing: { readonly channel: SoundChannel; readonly volume: number } | undefined;
  let previewTimer: ReturnType<typeof setTimeout> | undefined;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const ensure = () => {
    graph ??= makeGraph();
    if (graph.context.state === "suspended") void graph.context.resume();
    return graph;
  };

  const target = (channel: SoundChannel) => {
    if (previewing) return previewing.channel === channel ? loudness(previewing.volume) : 0;
    return scene.playing ? loudness(scene.mix[channel]) : 0;
  };

  const apply = () => {
    const audible = channels.some((channel) => target(channel) > 0);
    if (!graph && !audible) return;
    const current = audible ? ensure() : graph;
    if (!current) return;
    for (const channel of channels) {
      const { gain, level } = current.channels[channel];
      gain.gain.setTargetAtTime(
        target(channel) * level,
        current.context.currentTime,
        fadeSeconds / 3,
      );
    }
    clearTimeout(idleTimer);
    if (!audible) idleTimer = setTimeout(() => void current.context.suspend(), idleMs);
  };

  return {
    sync: (next) => {
      if (sameScene(scene, next)) return;
      scene = next;
      apply();
    },
    preview: (channel, volume) => {
      previewing = { channel, volume: Math.max(30, volume) };
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        previewing = undefined;
        apply();
      }, previewMs);
      apply();
    },
    chime: () => {
      playChime(ensure().context);
      apply();
    },
    dispose: () => {
      clearTimeout(previewTimer);
      clearTimeout(idleTimer);
      void graph?.context.close();
      graph = undefined;
    },
  };
};

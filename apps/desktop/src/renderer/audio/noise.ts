import type { SoundChannel } from "./sound.ts";

export interface Channel {
  readonly gain: GainNode;
  readonly level: number;
}

export interface Graph {
  readonly context: AudioContext;
  readonly channels: Record<SoundChannel, Channel>;
}

const loopBuffer = (context: AudioContext, fill: (data: Float32Array) => void) => {
  const buffer = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  fill(buffer.getChannelData(0));
  return buffer;
};

const pink = (data: Float32Array) => {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let index = 0; index < data.length; index++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[index] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
  }
};

const brown = (data: Float32Array) => {
  let last = 0;
  for (let index = 0; index < data.length; index++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[index] = last * 3.5;
  }
};

const source = (context: AudioContext, buffer: AudioBuffer) => {
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.loop = true;
  node.start();
  return node;
};

const filter = (context: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) => {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
};

const swell = (context: AudioContext, target: AudioParam, rate: number, depth: number) => {
  const lfo = context.createOscillator();
  const amount = context.createGain();
  lfo.frequency.value = rate;
  amount.gain.value = depth;
  lfo.connect(amount).connect(target);
  lfo.start();
};

const chain = (first: AudioNode, ...rest: ReadonlyArray<AudioNode>) =>
  rest.reduce((node, next) => node.connect(next), first);

const makeChannel = (
  context: AudioContext,
  level: number,
  build: (output: GainNode) => void,
): Channel => {
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(context.destination);
  build(gain);
  return { gain, level };
};

export const makeGraph = (): Graph => {
  const context = new AudioContext();
  const pinkBuffer = loopBuffer(context, pink);
  const brownBuffer = loopBuffer(context, brown);
  const rain = makeChannel(context, 0.9, (output) => {
    const body = context.createGain();
    body.gain.value = 0.8;
    swell(context, body.gain, 0.13, 0.15);
    chain(
      source(context, pinkBuffer),
      filter(context, "highpass", 700),
      filter(context, "lowpass", 7000),
      body,
      output,
    );
    const patter = context.createGain();
    patter.gain.value = 0.25;
    swell(context, patter.gain, 3.1, 0.12);
    chain(source(context, pinkBuffer), filter(context, "bandpass", 2600, 1.4), patter, output);
  });
  const cafe = makeChannel(context, 1.2, (output) => {
    const murmur = context.createGain();
    murmur.gain.value = 0.7;
    swell(context, murmur.gain, 0.21, 0.25);
    chain(
      source(context, brownBuffer),
      filter(context, "bandpass", 520, 0.9),
      filter(context, "peaking", 1400, 1),
      murmur,
      output,
    );
    const room = context.createGain();
    room.gain.value = 0.12;
    chain(source(context, pinkBuffer), filter(context, "bandpass", 1800, 0.6), room, output);
  });
  const brownNoise = makeChannel(context, 0.8, (output) => {
    chain(source(context, brownBuffer), filter(context, "lowpass", 900), output);
  });
  return { context, channels: { rain, cafe, brown: brownNoise } };
};

export type Tick = {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
};

const tick = (degrees: number, inner: number, outer: number): Tick => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x1: 50 + inner * cos, y1: 50 + inner * sin, x2: 50 + outer * cos, y2: 50 + outer * sin };
};

export const minorTicks: ReadonlyArray<Tick> = Array.from({ length: 60 }, (_, i) =>
  tick(i * 6, 48.5, 50),
);

export const majorTicks: ReadonlyArray<Tick> = Array.from({ length: 12 }, (_, i) =>
  tick(i * 30, 47.2, 50),
);

export const clampFraction = (value: number): number => Math.max(0, Math.min(1, value));

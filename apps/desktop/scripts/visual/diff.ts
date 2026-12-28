import type { Image } from "./png.ts";

const tolerance = 40;

export interface Diff {
  readonly percent: number;
  readonly overlay: Image;
}

const at = (image: Image, x: number, y: number, channel: number) =>
  x < image.width && y < image.height ? (image.rgba[(y * image.width + x) * 4 + channel] ?? 0) : 0;

export const compare = (design: Image, app: Image): Diff => {
  const width = Math.max(design.width, app.width);
  const height = Math.max(design.height, app.height);
  const rgba = new Uint8Array(width * height * 4);
  let changed = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const gap = Math.max(
        Math.abs(at(design, x, y, 0) - at(app, x, y, 0)),
        Math.abs(at(design, x, y, 1) - at(app, x, y, 1)),
        Math.abs(at(design, x, y, 2) - at(app, x, y, 2)),
      );
      const out = (y * width + x) * 4;
      const inside = x < app.width && y < app.height && x < design.width && y < design.height;
      if (gap > tolerance || !inside) {
        changed += 1;
        rgba.set([230, 30, 90, 255], out);
      } else {
        const luma = (at(app, x, y, 0) * 3 + at(app, x, y, 1) * 6 + at(app, x, y, 2)) / 10;
        const faded = Math.round(200 + luma / 5);
        rgba.set([faded, faded, faded, 255], out);
      }
    }
  }
  return {
    percent: (changed / (width * height)) * 100,
    overlay: { width, height, rgba },
  };
};

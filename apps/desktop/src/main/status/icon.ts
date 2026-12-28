import { crc32, deflateSync } from "node:zlib";

export type Tone = "brand" | "focus" | "break" | "paused";

export interface Mark {
  readonly tone: Tone;
  readonly filled: number;
}

const colors: Record<Tone, readonly [number, number, number]> = {
  brand: [0xe0, 0x60, 0x3f],
  focus: [0xe0, 0x60, 0x3f],
  break: [0x3a, 0x9b, 0x7a],
  paused: [0x8a, 0x84, 0x7e],
};

const samples = 4;

const inRoundedSquare = (x: number, y: number, radius: number) => {
  const cx = Math.min(Math.max(x, radius), 1 - radius);
  const cy = Math.min(Math.max(y, radius), 1 - radius);
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
};

const inPie = (x: number, y: number, mark: Mark) => {
  const dx = x - 0.5;
  const dy = y - 0.5;
  if (dx * dx + dy * dy > 0.25 ** 2) return false;
  const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
  return mark.tone === "brand" ? turn >= 0.25 : turn < mark.filled;
};

const inRing = (x: number, y: number) => {
  const distance = (x - 0.5) ** 2 + (y - 0.5) ** 2;
  return distance <= 0.25 ** 2 && distance >= 0.19 ** 2;
};

export const drawMark = (size: number, mark: Mark): Buffer => {
  const [red, green, blue] = colors[mark.tone];
  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let shape = 0;
      let white = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const x = (px + (sx + 0.5) / samples) / size;
          const y = (py + (sy + 0.5) / samples) / size;
          if (!inRoundedSquare(x, y, 0.24)) continue;
          shape++;
          if (inPie(x, y, mark) || (mark.tone !== "brand" && inRing(x, y))) white++;
        }
      }
      const offset = (py * size + px) * 4;
      const share = shape === 0 ? 0 : white / shape;
      pixels[offset] = Math.round(red + (255 - red) * share);
      pixels[offset + 1] = Math.round(green + (255 - green) * share);
      pixels[offset + 2] = Math.round(blue + (255 - blue) * share);
      pixels[offset + 3] = Math.round((shape / samples ** 2) * 255);
    }
  }
  return pixels;
};

const chunk = (type: string, data: Buffer) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
};

export const encodePng = (size: number, rgba: Buffer): Buffer => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let row = 0; row < size; row++) {
    rgba.copy(rows, row * (size * 4 + 1) + 1, row * size * 4, (row + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

export const markPng = (size: number, mark: Mark) => encodePng(size, drawMark(size, mark));

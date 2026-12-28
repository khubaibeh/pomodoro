import { Effect, Schema } from "effect";
import * as NodeZlib from "node:zlib";

export class PngError extends Schema.TaggedError<PngError, { readonly brand: unique symbol }>()(
  "PngError",
  {
    message: Schema.String,
  },
) {}

export interface Image {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);

const channelsOf = (colorType: number) => {
  if (colorType === 6) return 4;
  if (colorType === 2) return 3;
  return 0;
};

const paeth = (left: number, up: number, corner: number) => {
  const base = left + up - corner;
  const toLeft = Math.abs(base - left);
  const toUp = Math.abs(base - up);
  const toCorner = Math.abs(base - corner);
  if (toLeft <= toUp && toLeft <= toCorner) return left;
  return toUp <= toCorner ? up : corner;
};

const unfilter = (raw: Uint8Array, width: number, height: number, channels: number) => {
  const stride = width * channels;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)] ?? 0;
    const from = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[from + x] ?? 0;
      const left = x >= channels ? (pixels[row + x - channels] ?? 0) : 0;
      const up = y > 0 ? (pixels[row - stride + x] ?? 0) : 0;
      const corner = x >= channels && y > 0 ? (pixels[row - stride + x - channels] ?? 0) : 0;
      const predicted =
        filter === 1
          ? left
          : filter === 2
            ? up
            : filter === 3
              ? (left + up) >> 1
              : filter === 4
                ? paeth(left, up, corner)
                : 0;
      pixels[row + x] = (value + predicted) & 255;
    }
  }
  return pixels;
};

const toRgba = (pixels: Uint8Array, channels: number) => {
  if (channels === 4) return pixels;
  const rgba = new Uint8Array((pixels.length / 3) * 4);
  for (let from = 0, to = 0; from < pixels.length; from += 3, to += 4) {
    rgba[to] = pixels[from] ?? 0;
    rgba[to + 1] = pixels[from + 1] ?? 0;
    rgba[to + 2] = pixels[from + 2] ?? 0;
    rgba[to + 3] = 255;
  }
  return rgba;
};

export const decodePng = (bytes: Uint8Array) =>
  Effect.gen(function* () {
    if (!signature.every((byte, index) => bytes[index] === byte))
      return yield* new PngError({ message: "not a PNG" });
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const parts: Array<Uint8Array> = [];
    let width = 0;
    let height = 0;
    let channels = 0;
    for (let at = 8; at + 8 <= bytes.length;) {
      const length = view.getUint32(at);
      const kind = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
      const body = bytes.subarray(at + 8, at + 8 + length);
      if (kind === "IHDR") {
        width = view.getUint32(at + 8);
        height = view.getUint32(at + 12);
        channels = body[8] === 8 && body[12] === 0 ? channelsOf(body[9] ?? 0) : 0;
      }
      if (kind === "IDAT") parts.push(body);
      at += length + 12;
    }
    if (channels === 0) return yield* new PngError({ message: "only 8-bit RGB or RGBA PNG" });
    const raw = yield* Effect.try({
      try: () => new Uint8Array(NodeZlib.inflateSync(Buffer.concat(parts))),
      catch: () => new PngError({ message: "bad image data" }),
    });
    const image: Image = {
      width,
      height,
      rgba: toRgba(unfilter(raw, width, height, channels), channels),
    };
    return image;
  });

const chunk = (kind: string, body: Uint8Array) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(kind, 4, "latin1");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(NodeZlib.crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
};

export const encodePng = (image: Image) =>
  Effect.try({
    try: () => pack(image),
    catch: () => new PngError({ message: "could not compress the image" }),
  });

const pack = (image: Image) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const stride = image.width * 4;
  const raw = Buffer.alloc((stride + 1) * image.height);
  for (let y = 0; y < image.height; y += 1)
    raw.set(image.rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  return new Uint8Array(
    Buffer.concat([
      signature,
      chunk("IHDR", header),
      chunk("IDAT", NodeZlib.deflateSync(raw)),
      chunk("IEND", new Uint8Array()),
    ]),
  );
};

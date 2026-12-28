import { Effect, Schema } from "effect";
import * as NodePath from "node:path";
import { build } from "vite-plus";

export class BundleError extends Schema.TaggedError<
  BundleError,
  { readonly brand: unique symbol }
>()("BundleError", { target: Schema.String, cause: Schema.Defect() }) {}

export const appDir = NodePath.resolve(import.meta.dirname, "..", "..");

interface Target {
  readonly name: string;
  readonly entry: string;
  readonly outDir: string;
  readonly fileName: string;
  readonly format: "es" | "cjs";
}

const targets: ReadonlyArray<Target> = [
  {
    name: "main",
    entry: "src/main/main.ts",
    outDir: "dist/main",
    fileName: "main.js",
    format: "es",
  },
  {
    name: "preload",
    entry: "src/preload/preload.ts",
    outDir: "dist/preload",
    fileName: "preload.cjs",
    format: "cjs",
  },
];

const bundle = (target: Target, minify: boolean) =>
  Effect.tryPromise({
    try: () =>
      build({
        configFile: false,
        root: appDir,
        logLevel: "warn",
        publicDir: false,
        build: {
          ssr: target.entry,
          outDir: target.outDir,
          emptyOutDir: true,
          minify,
          target: "node22",
          rolldownOptions: {
            external: ["electron"],
            output: { format: target.format, entryFileNames: target.fileName },
          },
        },
        ssr: { noExternal: true, target: "node" },
      }),
    catch: (cause) => new BundleError({ target: target.name, cause }),
  });

export const bundleNode = (minify: boolean) =>
  Effect.forEach(targets, (target) => bundle(target, minify), { discard: true });

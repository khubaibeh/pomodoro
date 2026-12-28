import { Effect, FileSystem, Option, Schema } from "effect";
import { type BrowserWindow, screen } from "electron";

const Size = Schema.Int.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(200)));

export const Bounds = Schema.Struct({
  x: Schema.Int,
  y: Schema.Int,
  width: Size,
  height: Size,
  maximized: Schema.Boolean,
});
export type Bounds = typeof Bounds.Type;

const BoundsJson = Schema.fromJsonString(Bounds);

const isVisible = (bounds: Bounds) =>
  screen.getAllDisplays().some(({ workArea }) => {
    const right = Math.min(bounds.x + bounds.width, workArea.x + workArea.width);
    const bottom = Math.min(bounds.y + bounds.height, workArea.y + workArea.height);
    return (
      right - Math.max(bounds.x, workArea.x) >= 100 && bottom - Math.max(bounds.y, workArea.y) >= 50
    );
  });

export const loadBounds = (path: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(path).pipe(Effect.option);
    return Option.filter(Option.flatMap(text, Schema.decodeUnknownOption(BoundsJson)), isVisible);
  });

export const rememberBounds = (path: string, window: BrowserWindow) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    let latest: Option.Option<Bounds> = Option.none();
    window.on("close", () => {
      const { x, y, width, height } = window.getNormalBounds();
      latest = Option.some({ x, y, width, height, maximized: window.isMaximized() });
    });
    yield* Effect.addFinalizer(() =>
      Option.match(latest, {
        onNone: () => Effect.void,
        onSome: (bounds) =>
          fs
            .writeFileString(path, Schema.encodeSync(BoundsJson)(bounds))
            .pipe(
              Effect.catchTag("PlatformError", (error) =>
                Effect.logError("Could not save the window size", error),
              ),
            ),
      }),
    );
  });

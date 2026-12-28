import { Schema } from "effect";

export const Storage = Schema.TaggedUnion({
  Writable: {},
  ReadOnlyNewer: {},
  Memory: { cause: Schema.String },
  Recovered: { badPath: Schema.String },
});
export type Storage = typeof Storage.Type;

export const Watcher = Schema.TaggedUnion({
  Off: {},
  Starting: {},
  Watching: {},
  Backoff: { attempt: Schema.Int },
  Failed: { reason: Schema.String },
});
export type Watcher = typeof Watcher.Type;

export const keepsChanges = (storage: Storage): boolean =>
  Storage.guards.Writable(storage) || Storage.guards.Recovered(storage);

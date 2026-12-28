export interface ListChanges<A, Id> {
  readonly added: ReadonlyArray<A>;
  readonly changed: ReadonlyArray<{ readonly before: A; readonly after: A }>;
  readonly removed: ReadonlyArray<Id>;
}

export const diffList = <A extends { readonly id: unknown }>(
  before: ReadonlyArray<A>,
  after: ReadonlyArray<A>,
): ListChanges<A, A["id"]> => {
  const previous = new Map(before.map((item) => [item.id, item]));
  const next = new Set(after.map((item) => item.id));
  const added: Array<A> = [];
  const changed: Array<{ readonly before: A; readonly after: A }> = [];
  for (const item of after) {
    const old = previous.get(item.id);
    if (old === undefined) added.push(item);
    else if (old !== item) changed.push({ before: old, after: item });
  }
  return {
    added,
    changed,
    removed: before.filter((item) => !next.has(item.id)).map((item) => item.id),
  };
};

export const diffValues = <A>(
  before: ReadonlyArray<A>,
  after: ReadonlyArray<A>,
): { readonly added: ReadonlyArray<A>; readonly removed: ReadonlyArray<A> } => {
  const previous = new Set(before);
  const next = new Set(after);
  return {
    added: after.filter((value) => !previous.has(value)),
    removed: before.filter((value) => !next.has(value)),
  };
};

export const diffRecord = <K extends string, V>(
  before: Readonly<Record<K, V>>,
  after: Readonly<Record<K, V>>,
): { readonly set: ReadonlyArray<readonly [K, V]>; readonly removed: ReadonlyArray<K> } => {
  const keys = (record: Readonly<Record<K, V>>) =>
    Object.keys(record).filter((key): key is K => Object.hasOwn(record, key));
  return {
    set: keys(after)
      .filter((key) => before[key] !== after[key])
      .map((key) => [key, after[key]] as const),
    removed: keys(before).filter((key) => !Object.hasOwn(after, key)),
  };
};

export type Edge = "first" | "last";

export interface Layout<A> {
  readonly first: ReadonlyArray<A>;
  readonly last: ReadonlyArray<A>;
  readonly renumber: boolean;
}

export const layoutOf = <A extends { readonly id: unknown }>(
  before: ReadonlyArray<A>,
  after: ReadonlyArray<A>,
): Layout<A> => {
  const old = new Set(before.map((item) => item.id));
  const head = after.findIndex((item) => old.has(item.id));
  const split = head === -1 ? after.length : head;
  const first = after.slice(0, split);
  const last = after.slice(split).filter((item) => !old.has(item.id));
  const kept = new Set(after.map((item) => item.id));
  const expected = [
    ...first.map((item) => item.id),
    ...before.filter((item) => kept.has(item.id)).map((item) => item.id),
    ...last.map((item) => item.id),
  ];
  return {
    first,
    last,
    renumber: expected.some((id, index) => id !== after[index]?.id),
  };
};

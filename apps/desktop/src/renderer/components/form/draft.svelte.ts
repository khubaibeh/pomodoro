type Edit<T> = { readonly from: T; readonly value: T };

export class Draft<T> {
  readonly #source: () => T;
  #edit = $state.raw<Edit<T> | undefined>();

  constructor(source: () => T) {
    this.#source = source;
  }

  get value(): T {
    return this.#edit === undefined ? this.#source() : this.#edit.value;
  }

  set value(next: T) {
    const from = this.#edit?.from ?? this.#source();
    this.#edit = next === from ? undefined : { from, value: next };
  }

  get stale(): boolean {
    return this.#edit !== undefined && this.#edit.from !== this.#source();
  }

  readonly reset = (): void => {
    this.#edit = undefined;
  };
}

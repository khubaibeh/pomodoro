import { Effect, Option, Schema } from "effect";
import type { Page } from "./cdp.ts";
import { CheckError, waitFor } from "./check.ts";

const AxValue = Schema.Struct({ value: Schema.optional(Schema.Unknown) });

const AxNode = Schema.Struct({
  ignored: Schema.Boolean,
  role: Schema.optional(AxValue),
  name: Schema.optional(AxValue),
  backendDOMNodeId: Schema.optional(Schema.Number),
  properties: Schema.optional(Schema.Array(Schema.Struct({ name: Schema.String, value: AxValue }))),
});

const parseTree = Schema.decodeUnknownOption(Schema.Struct({ nodes: Schema.Array(AxNode) }));

const parseResolved = Schema.decodeUnknownOption(
  Schema.Struct({ object: Schema.Struct({ objectId: Schema.String }) }),
);

const parseCalled = Schema.decodeUnknownOption(
  Schema.Struct({ result: Schema.Struct({ value: Schema.optional(Schema.Unknown) }) }),
);

export type Role =
  | "button"
  | "link"
  | "switch"
  | "slider"
  | "textbox"
  | "spinbutton"
  | "dialog"
  | "alertdialog"
  | "heading"
  | "status";

const aliases: Record<Role, ReadonlyArray<string>> = {
  button: ["button", "toggleButton", "popUpButton"],
  link: ["link"],
  switch: ["switch"],
  slider: ["slider"],
  textbox: ["textbox", "searchbox"],
  spinbutton: ["spinbutton"],
  dialog: ["dialog"],
  alertdialog: ["alertdialog"],
  heading: ["heading"],
  status: ["status"],
};

export interface Control {
  readonly role: Role;
  readonly name: string;
  readonly node: number;
  readonly states: Readonly<Record<string, unknown>>;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

export const controls = (page: Page, role: Role) =>
  page.send("Accessibility.getFullAXTree").pipe(
    Effect.map((raw) =>
      Option.match(parseTree(raw), {
        onNone: (): ReadonlyArray<Control> => [],
        onSome: ({ nodes }) =>
          nodes.flatMap((node) =>
            !node.ignored &&
            node.backendDOMNodeId !== undefined &&
            aliases[role].includes(text(node.role?.value))
              ? [
                  {
                    role,
                    name: text(node.name?.value).trim(),
                    node: node.backendDOMNodeId,
                    states: Object.fromEntries(
                      (node.properties ?? []).map((property) => [
                        property.name,
                        property.value.value,
                      ]),
                    ),
                  },
                ]
              : [],
          ),
      }),
    ),
  );

const pick = (all: ReadonlyArray<Control>, name: string) =>
  Option.orElse(Option.fromNullishOr(all.find((control) => control.name === name)), () =>
    Option.fromNullishOr(all.find((control) => control.name.startsWith(name))),
  );

export const find = (page: Page, role: Role, name: string) =>
  waitFor(
    `${role} "${name}"`,
    Effect.map(controls(page, role), (all) => pick(all, name)),
  );

export const absent = (page: Page, role: Role, name: string) =>
  waitFor(
    `${role} "${name}" goes away`,
    Effect.map(controls(page, role), (all) =>
      Option.isNone(pick(all, name)) ? Option.some(true) : Option.none(),
    ),
  );

export const has = (page: Page, role: Role, name: string) =>
  Effect.map(controls(page, role), (all) => Option.isSome(pick(all, name)));

export const call = (page: Page, control: Control, body: string, arg?: unknown) =>
  Effect.gen(function* () {
    const resolved = parseResolved(
      yield* page.send("DOM.resolveNode", { backendNodeId: control.node }),
    );
    if (Option.isNone(resolved))
      return yield* new CheckError({ message: `Lost ${control.role} "${control.name}"` });
    const called = yield* page.send("Runtime.callFunctionOn", {
      objectId: resolved.value.object.objectId,
      functionDeclaration: `function (arg) { ${body} }`,
      arguments: [{ value: arg }],
      returnByValue: true,
      awaitPromise: true,
    });
    yield* page.send("Runtime.releaseObject", { objectId: resolved.value.object.objectId });
    return Option.flatMap(parseCalled(called), ({ result }) => Option.fromNullishOr(result.value));
  });

export const press = (page: Page, role: Role, name: string) =>
  Effect.gen(function* () {
    const control = yield* waitFor(
      `enabled ${role} "${name}"`,
      Effect.map(controls(page, role), (all) =>
        Option.filter(pick(all, name), (found) => found.states["disabled"] !== true),
      ),
    );
    yield* call(page, control, `this.scrollIntoView({ block: "center" }); this.click();`);
    return control;
  });

const setValue = `const proto = Object.getPrototypeOf(this);
  Object.getOwnPropertyDescriptor(proto, "value").set.call(this, String(arg));
  this.dispatchEvent(new Event("input", { bubbles: true }));
  this.dispatchEvent(new Event("change", { bubbles: true }));`;

export const type = (page: Page, label: string, value: string, role: Role = "textbox") =>
  Effect.flatMap(find(page, role, label), (control) => call(page, control, setValue, value));

export const slide = (page: Page, label: string, value: number) =>
  Effect.flatMap(find(page, "slider", label), (control) => call(page, control, setValue, value));

export const key = (page: Page, name: "Enter" | "Escape" | "Tab") =>
  Effect.gen(function* () {
    const code = { Enter: 13, Escape: 27, Tab: 9 }[name];
    const down = {
      type: "keyDown",
      key: name,
      code: name,
      windowsVirtualKeyCode: code,
      ...(name === "Enter" ? { text: "\r" } : {}),
    };
    yield* page.send("Input.dispatchKeyEvent", down);
    yield* page.send("Input.dispatchKeyEvent", { ...down, type: "keyUp", text: undefined });
  });

export const submit = (page: Page, label: string, role: Role = "textbox") =>
  Effect.gen(function* () {
    const control = yield* find(page, role, label);
    yield* call(page, control, "this.focus();");
    yield* key(page, "Enter");
  });

export const stateOf = (page: Page, role: Role, name: string, state: string, expected: unknown) =>
  waitFor(
    `${role} "${name}" has ${state} = ${String(expected)}`,
    Effect.map(controls(page, role), (all) =>
      Option.fromNullishOr(
        all.find((found) => found.name.startsWith(name) && found.states[state] === expected),
      ),
    ),
  );

export const shows = (page: Page, phrase: string) =>
  waitFor(
    `the text "${phrase}"`,
    page
      .evaluate(`document.body.innerText.includes(${JSON.stringify(phrase)})`)
      .pipe(Effect.map((found) => (found === true ? Option.some(true) : Option.none()))),
  );

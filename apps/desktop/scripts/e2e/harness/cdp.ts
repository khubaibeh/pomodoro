import { Deferred, Effect, Option, Schema } from "effect";

export class CdpError extends Schema.TaggedError<CdpError>()("CdpError", {
  method: Schema.String,
  message: Schema.String,
}) {}

const Reply = Schema.Struct({
  id: Schema.Number,
  result: Schema.optional(Schema.Unknown),
  error: Schema.optional(Schema.Struct({ message: Schema.String })),
});

const parseReply = Schema.decodeUnknownOption(Schema.fromJsonString(Reply));

const Evaluated = Schema.Struct({
  result: Schema.Struct({ value: Schema.optional(Schema.Unknown) }),
  exceptionDetails: Schema.optional(
    Schema.Struct({
      text: Schema.String,
      exception: Schema.optional(Schema.Struct({ description: Schema.optional(Schema.String) })),
    }),
  ),
});

const parseEvaluated = Schema.decodeUnknownOption(Evaluated);

const Screenshot = Schema.Struct({ data: Schema.String });

const parseScreenshot = Schema.decodeUnknownOption(Screenshot);

export interface Page {
  readonly send: (method: string, params?: object) => Effect.Effect<unknown, CdpError>;
  readonly evaluate: (expression: string) => Effect.Effect<unknown, CdpError>;
  readonly screenshot: Effect.Effect<Uint8Array, CdpError>;
}

const opened = (socket: WebSocket) =>
  Effect.callback<void, CdpError>((resume) => {
    socket.addEventListener("open", () => resume(Effect.void), { once: true });
    socket.addEventListener(
      "error",
      () => resume(Effect.fail(new CdpError({ method: "connect", message: "socket error" }))),
      { once: true },
    );
  });

export const connectPage = (url: string) =>
  Effect.gen(function* () {
    const socket = yield* Effect.acquireRelease(
      Effect.sync(() => new WebSocket(url)),
      (open) => Effect.sync(() => open.close()),
    );
    yield* opened(socket);
    const waiting = new Map<number, Deferred.Deferred<unknown, CdpError>>();
    let nextId = 0;
    socket.addEventListener("message", (event) => {
      const reply = parseReply(String(event.data));
      if (Option.isNone(reply)) return;
      const deferred = waiting.get(reply.value.id);
      if (!deferred) return;
      waiting.delete(reply.value.id);
      const { error, result } = reply.value;
      Deferred.doneUnsafe(
        deferred,
        error
          ? Effect.fail(new CdpError({ method: "reply", message: error.message }))
          : Effect.succeed(result),
      );
    });

    const send = (method: string, params: object = {}) =>
      Effect.gen(function* () {
        nextId += 1;
        const id = nextId;
        const deferred = yield* Deferred.make<unknown, CdpError>();
        waiting.set(id, deferred);
        socket.send(JSON.stringify({ id, method, params }));
        return yield* Deferred.await(deferred).pipe(
          Effect.timeoutOrElse({
            duration: "10 seconds",
            orElse: () => Effect.fail(new CdpError({ method, message: "no reply" })),
          }),
        );
      });

    const evaluate = (expression: string) =>
      send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }).pipe(
        Effect.flatMap((raw) => {
          const evaluated = parseEvaluated(raw);
          if (Option.isNone(evaluated))
            return Effect.fail(new CdpError({ method: "Runtime.evaluate", message: "bad reply" }));
          const { result, exceptionDetails } = evaluated.value;
          if (exceptionDetails)
            return Effect.fail(
              new CdpError({
                method: "Runtime.evaluate",
                message: exceptionDetails.exception?.description ?? exceptionDetails.text,
              }),
            );
          return Effect.succeed(result.value);
        }),
      );

    const screenshot = send("Page.captureScreenshot", { format: "png" }).pipe(
      Effect.flatMap((raw) => {
        const shot = parseScreenshot(raw);
        return Option.isNone(shot)
          ? Effect.fail(new CdpError({ method: "Page.captureScreenshot", message: "bad reply" }))
          : Effect.succeed(Uint8Array.from(Buffer.from(shot.value.data, "base64")));
      }),
    );

    const page: Page = { send, evaluate, screenshot };
    return page;
  });

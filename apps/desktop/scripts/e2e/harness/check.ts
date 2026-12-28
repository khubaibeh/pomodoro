import { Console, type Duration, Effect, Option, Schedule, Schema } from "effect";

export class CheckError extends Schema.TaggedError<CheckError>()("CheckError", {
  message: Schema.String,
}) {}

export const ensure = (ok: boolean, message: string) =>
  ok ? Effect.void : Effect.fail(new CheckError({ message }));

export const waitFor = <A, E, R>(
  message: string,
  probe: Effect.Effect<Option.Option<A>, E, R>,
  timeout: Duration.Input = "10 seconds",
): Effect.Effect<A, E | CheckError, R> => {
  const missing = new CheckError({ message: `Timed out: ${message}` });
  return probe.pipe(
    Effect.flatMap((found) =>
      Option.match(found, {
        onSome: Effect.succeed,
        onNone: () => Effect.fail(missing),
      }),
    ),
    Effect.retry({
      schedule: Schedule.spaced("100 millis"),
      while: (error) => error === missing,
    }),
    Effect.timeoutOrElse({ duration: timeout, orElse: () => Effect.fail(missing) }),
  );
};

export const step = <A, E, R>(name: string, effect: Effect.Effect<A, E, R>) =>
  Console.log(`  - ${name}`).pipe(Effect.andThen(effect));

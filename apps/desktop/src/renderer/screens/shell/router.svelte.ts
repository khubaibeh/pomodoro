import { Effect, Stream } from "effect";
import { DisplayPhase } from "@pomodoro/core/phase";
import type { SessionId } from "@pomodoro/core/model";
import type { Component } from "svelte";
import { forkUntilCleanup } from "../../components/shared/fiber.ts";
import { app } from "../../state/app.svelte.ts";
import { companionRoutes } from "../companion/routes.ts";
import { historyRoutes } from "../history/routes.ts";
import { planningRoutes } from "../planning/routes.ts";
import { sessionRoutes } from "../session/routes.ts";
import { settingsRoutes } from "../settings/routes.ts";
import { setupRoutes } from "../setup/routes.ts";

const table = {
  ...sessionRoutes,
  ...setupRoutes,
  ...planningRoutes,
  ...historyRoutes,
  ...companionRoutes,
  ...settingsRoutes,
};

export type Route = keyof typeof table;

type Entry = {
  readonly title: string;
  readonly parent?: Route;
  readonly screen: () => Component;
};

const entries: Readonly<Record<Route, Entry>> = table;

const isRoute = (value: string): value is Route => Object.hasOwn(entries, value);

const parseHash = (hash: string): Route => {
  const name = hash.replace(/^#\/?/, "");
  return isRoute(name) ? name : "timer";
};

export const titleOf = (route: Route): string => entries[route].title;

export const screenOf = (route: Route): Component => entries[route].screen();

const pendingReview = (): SessionId | undefined =>
  DisplayPhase.$is("AwaitingReview")(app.display) ? app.display.id : undefined;

const shown = (route: Route, pending: SessionId | undefined, aside: SessionId | undefined): Route =>
  route === "timer" && pending !== undefined && pending !== aside
    ? "review"
    : route === "review" && pending === undefined
      ? "timer"
      : route;

class Router {
  #route = $state<Route>("timer");

  #aside = $state<SessionId | undefined>();
  readonly #shown = $derived(shown(this.#route, pendingReview(), this.#aside));

  get route(): Route {
    return this.#shown;
  }

  get parent(): Route | undefined {
    return entries[this.#shown].parent;
  }

  readonly go = (route: Route): void => {
    if (this.#shown === "review" && route !== "review") this.#aside = pendingReview();
    this.#route = route;
    const hash = `#/${route}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  };

  readonly back = (): void => {
    this.go(this.parent ?? "timer");
  };

  readonly connect = (): (() => void) => {
    const sync = (): void => {
      this.#route = parseHash(window.location.hash);
    };
    sync();
    return forkUntilCleanup(
      Stream.runForEach(
        Stream.merge(
          Stream.fromEventListener(window, "popstate"),
          Stream.fromEventListener(window, "hashchange"),
        ),
        () => Effect.sync(sync),
      ),
    );
  };
}

export const router = new Router();

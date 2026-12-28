import type { Component } from "svelte";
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

class Router {
  #route = $state<Route>("timer");

  get route(): Route {
    return this.#route;
  }

  get parent(): Route | undefined {
    return entries[this.#route].parent;
  }

  readonly go = (route: Route): void => {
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
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  };
}

export const router = new Router();

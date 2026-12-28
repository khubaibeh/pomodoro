import { type Period, startOfDay } from "@pomodoro/core/history";
import type { SessionId, SessionRecord } from "@pomodoro/core/model";
import { app } from "../../state/app.svelte.ts";
import { router } from "../shell/router.svelte.ts";

const dayMs = 24 * 60 * 60 * 1000;

const offsetOf = (at: number, now: number): number =>
  Math.min(0, Math.round((startOfDay(at) - startOfDay(now)) / dayMs));

class LogView {
  #day = $state(0);
  #picked = $state<SessionId | undefined>();
  #editing = $state(false);
  #period = $state<Period>("Week");

  get day() {
    return this.#day;
  }

  get session() {
    return this.#picked === undefined ? undefined : app.sessionById(this.#picked);
  }

  get editing() {
    return this.#editing && this.session !== undefined;
  }

  get period() {
    return this.#period;
  }

  readonly isPicked = (row: SessionRecord): boolean =>
    row.id === this.#picked &&
    (router.route === "details" || (router.route === "add-time" && this.#editing));

  readonly previousDay = (): void => {
    this.#day -= 1;
    router.go("log");
  };

  readonly nextDay = (): void => {
    this.#day = Math.min(0, this.#day + 1);
    router.go("log");
  };

  readonly open = (row: SessionRecord): void => {
    this.#picked = row.id;
    this.#day = offsetOf(row.start, app.today);
    router.go("details");
  };

  readonly add = (): void => {
    this.#editing = false;
    router.go("add-time");
  };

  readonly edit = (): void => {
    this.#editing = true;
    router.go("add-time");
  };

  readonly saved = (id: SessionId): void => {
    this.#picked = id;
    const row = app.sessionById(id);
    if (row) this.#day = offsetOf(row.start, app.today);
    this.#editing = false;
    router.go("log");
  };

  readonly close = (): void => {
    router.go("log");
  };

  readonly deleted = (): void => {
    this.#picked = undefined;
    router.go("log");
  };

  readonly choosePeriod = (period: Period): void => {
    this.#period = period;
  };
}

export const logView = new LogView();

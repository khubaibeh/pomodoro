import { type Period, startOfDay } from "@pomodoro/core/history";
import type { SessionId, SessionRecord } from "@pomodoro/core/model";
import { app } from "../../state/app.svelte.ts";
import { router } from "../shell/router.svelte.ts";

const dayMs = 24 * 60 * 60 * 1000;

const offsetOf = (at: number, today: number): number =>
  Math.min(0, Math.round((startOfDay(at) - today) / dayMs));

class LogView {
  #date = $state<number | undefined>();
  #picked = $state<SessionId | undefined>();
  #editing = $state(false);
  #period = $state<Period>("Week");

  get day() {
    return this.#date === undefined ? 0 : offsetOf(this.#date, app.today);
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
    this.#date = startOfDay(app.today, this.day - 1);
    router.go("log");
  };

  readonly nextDay = (): void => {
    this.#date = startOfDay(app.today, Math.min(0, this.day + 1));
    router.go("log");
  };

  readonly open = (row: SessionRecord): void => {
    this.#picked = row.id;
    this.#date = startOfDay(row.start);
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
    if (row) this.#date = startOfDay(row.start);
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

import type { TaskId } from "@pomodoro/core/model";
import { app } from "../../state/app.svelte.ts";

type Ask = { readonly taskId: TaskId | undefined; readonly after: (() => void) | undefined };

class FocusStart {
  #ask = $state.raw<Ask>();

  get asking(): boolean {
    return this.#ask !== undefined;
  }

  readonly start = (taskId?: TaskId, after?: () => void): void => {
    if (app.isAwaitingReview) {
      this.#ask = { taskId, after };
      return;
    }
    app.startFocus(taskId);
    after?.();
  };

  readonly toggle = (): void => {
    if (app.isAwaitingReview) this.start();
    else app.toggle();
  };

  readonly confirm = (): void => {
    const ask = this.#ask;
    this.#ask = undefined;
    if (ask === undefined) return;
    app.discardReview();
    app.startFocus(ask.taskId);
    ask.after?.();
  };

  readonly cancel = (): void => {
    this.#ask = undefined;
  };
}

export const focusStart = new FocusStart();

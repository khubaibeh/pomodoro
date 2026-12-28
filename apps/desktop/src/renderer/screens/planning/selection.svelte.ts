import type { TaskId } from "@pomodoro/core/model";
import { app } from "../../state/app.svelte.ts";
import { router } from "../shell/router.svelte.ts";

class TaskView {
  #id = $state<TaskId | undefined>();

  get task() {
    return app.taskById(this.#id ?? null) ?? app.task;
  }

  readonly select = (id: TaskId): void => {
    this.#id = id;
  };

  readonly open = (id: TaskId): void => {
    this.#id = id;
    router.go("task");
  };

  readonly reset = (): void => {
    this.#id = undefined;
  };
}

export const taskView = new TaskView();

import { Option, Result } from "effect";
import { type AppState, type Task, ClockTime, Name, StepId, TaskId } from "../model/model.ts";
import type { FieldError } from "../history/history.ts";
import { type Env, isActive } from "../timer/timer.ts";

export interface TaskDraft {
  readonly name: string;
  readonly project: string;
  readonly due: string;
  readonly step: string;
}

export type TaskField = "name" | "project" | "due";

export const defaultProject = "Personal";

const parseDraft = (
  draft: Omit<TaskDraft, "step">,
): Result.Result<Pick<Task, "name" | "project" | "due">, FieldError<TaskField>> => {
  const name = Name.makeOption(draft.name.trim());
  if (Option.isNone(name)) return Result.fail({ field: "name", message: "Enter a task name." });
  const project = Name.makeOption(draft.project.trim() || defaultProject);
  if (Option.isNone(project))
    return Result.fail({ field: "project", message: "Use a shorter project name." });
  const due = ClockTime.makeOption(draft.due.trim());
  if (Option.isNone(due))
    return Result.fail({ field: "due", message: "Use 24-hour time, like 17:00." });
  return Result.succeed({ name: name.value, project: project.value, due: due.value });
};

const updateTask = (state: AppState, id: TaskId, change: (task: Task) => Task): AppState => ({
  ...state,
  tasks: state.tasks.map((task) => (task.id === id ? change(task) : task)),
});

export const addTask = (state: AppState, env: Env, draft: TaskDraft) =>
  Result.map(parseDraft(draft), (fields) => {
    const step = Name.makeOption(draft.step.trim());
    const task: Task = {
      id: TaskId.make(env.newId()),
      ...fields,
      steps: Option.isSome(step)
        ? [{ id: StepId.make(env.newId()), text: step.value, done: false }]
        : [],
      done: false,
    };
    const current = state.tasks.some((item) => item.id === state.taskId);
    return {
      id: task.id,
      state: {
        ...state,
        tasks: [...state.tasks, task],
        taskId: isActive(state) && current ? state.taskId : task.id,
      },
    };
  });

export const editTask = (state: AppState, id: TaskId, draft: Omit<TaskDraft, "step">) =>
  Result.map(parseDraft(draft), (fields) =>
    updateTask(state, id, (task) => ({ ...task, ...fields })),
  );

export const deleteTask = (state: AppState, id: TaskId): AppState => ({
  ...state,
  tasks: state.tasks.filter((task) => task.id !== id),
  taskId: state.taskId === id ? null : state.taskId,
});

export const toggleTask = (state: AppState, id: TaskId): AppState =>
  updateTask(state, id, (task) => ({ ...task, done: !task.done }));

export const chooseTask = (state: AppState, id: TaskId | null): AppState =>
  isActive(state) || (id !== null && !state.tasks.some((task) => task.id === id))
    ? state
    : { ...state, taskId: id };

export const addStep = (state: AppState, env: Env, taskId: TaskId, text: string) => {
  const step = Name.makeOption(text.trim());
  return Option.isNone(step)
    ? Result.fail<FieldError<"name">>({ field: "name", message: "Enter a name." })
    : Result.succeed(
        updateTask(state, taskId, (task) => ({
          ...task,
          steps: [...task.steps, { id: StepId.make(env.newId()), text: step.value, done: false }],
        })),
      );
};

export const toggleStep = (state: AppState, taskId: TaskId, stepId: StepId): AppState =>
  updateTask(state, taskId, (task) => ({
    ...task,
    steps: task.steps.map((step) => (step.id === stepId ? { ...step, done: !step.done } : step)),
  }));

export const deleteStep = (state: AppState, taskId: TaskId, stepId: StepId): AppState =>
  updateTask(state, taskId, (task) => ({
    ...task,
    steps: task.steps.filter((step) => step.id !== stepId),
  }));

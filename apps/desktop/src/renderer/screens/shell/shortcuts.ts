const typingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.closest("input, textarea, select, button, a, [role]") !== null);

export type Shortcut = "toggle" | "mini" | "new-task";

export const readShortcut = (event: KeyboardEvent): Shortcut | undefined => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.repeat)
    return undefined;
  if (document.querySelector("dialog[open]")) return undefined;
  if (event.key === " ") return typingTarget(event.target) ? undefined : "toggle";
  if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select"))
    return undefined;
  const key = event.key.toLowerCase();
  return key === "m" ? "mini" : key === "n" ? "new-task" : undefined;
};

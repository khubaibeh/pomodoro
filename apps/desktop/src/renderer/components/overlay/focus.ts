export const activeElement = (): HTMLElement | undefined =>
  document.activeElement instanceof HTMLElement ? document.activeElement : undefined;

export const releaseFocus = (node: HTMLDialogElement, target: HTMLElement | undefined): void => {
  node.close();
  const lost = document.activeElement === null || document.activeElement === document.body;
  if (lost && target?.isConnected) target.focus();
};

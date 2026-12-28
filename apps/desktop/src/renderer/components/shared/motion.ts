import { backOut, cubicOut } from "svelte/easing";
import { MediaQuery } from "svelte/reactivity";
import { slide, type TransitionConfig } from "svelte/transition";

const reduced = new MediaQuery("(prefers-reduced-motion: reduce)");

export const reducedMotion = (): boolean => reduced.current;

const still: TransitionConfig = { duration: 0 };

export const dialogOut = (_node: Element, sheet: boolean): TransitionConfig =>
  reducedMotion()
    ? still
    : {
        duration: 120,
        easing: cubicOut,
        css: (t) =>
          sheet
            ? `transform: translateY(${(1 - t) * 100}%); --scrim: ${t};`
            : `opacity: ${t}; transform: translateY(${(1 - t) * 6}px) scale(${0.98 + t * 0.02}); --scrim: ${t};`,
      };

export const row = (node: Element): TransitionConfig => {
  if (reducedMotion()) return still;
  const base = slide(node, { duration: 200, easing: cubicOut });
  return { ...base, css: (t, u) => `${base.css?.(t, u) ?? ""} opacity: ${t};` };
};

export const pop = (_node: Element, delay = 0): TransitionConfig =>
  reducedMotion()
    ? still
    : {
        delay,
        duration: 360,
        easing: backOut,
        css: (t) => `opacity: ${Math.min(1, t * 2)}; transform: scale(${0.6 + 0.4 * t});`,
      };

export const enter = (_node: Element, delay = 0): TransitionConfig =>
  reducedMotion()
    ? still
    : {
        delay,
        duration: 200,
        easing: cubicOut,
        css: (t) => `opacity: ${t}; transform: translateY(${(1 - t) * 4}px);`,
      };

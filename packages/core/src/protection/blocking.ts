import type { AppState, BlockedApps } from "../model/model.ts";
import { currentPhase, isRunning } from "../timer/timer.ts";

export type BlockedCategory = keyof BlockedApps;

export interface ForegroundWindow {
  readonly process: string;
  readonly title: string;
}

export interface BlockedHit {
  readonly category: BlockedCategory;
  readonly app: string;
}

interface Rule {
  readonly category: BlockedCategory;
  readonly app: string;
  readonly process: RegExp;
  readonly title: RegExp;
}

const never = /$^/;

const rules: ReadonlyArray<Rule> = [
  {
    category: "shorts",
    app: "YouTube Shorts",
    process: never,
    title: /\bshorts\b.*\byoutube\b|\byoutube\b.*\bshorts\b/i,
  },
  { category: "shorts", app: "Reels", process: never, title: /\breels\b/i },
  { category: "social", app: "Instagram", process: /^instagram$/i, title: /\binstagram\b/i },
  { category: "social", app: "TikTok", process: /^tiktok$/i, title: /\btiktok\b/i },
  { category: "social", app: "Facebook", process: /^facebook$/i, title: /\bfacebook\b/i },
  {
    category: "social",
    app: "X",
    process: /^twitter$/i,
    title: /\s\/ X\b|\btwitter\b|\bx\.com\b/i,
  },
  {
    category: "messages",
    app: "WhatsApp",
    process: /^whatsapp(\.root)?$/i,
    title: /\bwhatsapp\b/i,
  },
  { category: "messages", app: "Telegram", process: /^telegram$/i, title: /\btelegram\b/i },
];

export const matchBlocked = (
  window: ForegroundWindow,
  blocked: BlockedApps,
): BlockedHit | undefined => {
  const process = window.process.replace(/\.exe$/i, "");
  const rule = rules.find(
    (item) =>
      blocked[item.category] && (item.process.test(process) || item.title.test(window.title)),
  );
  return rule && { category: rule.category, app: rule.app };
};

export const isProtecting = (state: AppState): boolean =>
  isRunning(state) &&
  currentPhase(state) === "Focus" &&
  Object.values(state.settings.blocked).some(Boolean);

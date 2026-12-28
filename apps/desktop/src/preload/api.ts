import type { BlockedHit } from "@pomodoro/core/blocking";
import type { Envelope } from "@pomodoro/core/intent";
import type { AppState } from "@pomodoro/core/model";
import type { Storage, Watcher } from "@pomodoro/core/status";

export const channels = {
  snapshot: "state:snapshot",
  send: "state:send",
  changed: "state:changed",
  clear: "state:clear",
  command: "shell:command",
  blocked: "shell:blocked",
  protection: "shell:protection",
  getProtection: "shell:get-protection",
  openMini: "shell:open-mini",
  closeMini: "shell:close-mini",
  showReview: "shell:show-review",
  alwaysOnTop: "shell:always-on-top",
  saveCsv: "shell:save-csv",
  getOpenAtLogin: "shell:get-open-at-login",
  setOpenAtLogin: "shell:set-open-at-login",
  log: "shell:log",
} as const;

export const testChannels = {
  replace: "test:replace",
} as const;

export const testHooksVar = "COMPANION_TEST_HOOKS";

export type LogLevel = "Debug" | "Info" | "Warn" | "Error" | "Fatal";

export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly annotations: Readonly<Record<string, string>>;
}

export type ShellCommand = { readonly kind: "review" } | { readonly kind: "chime" };

export interface SessionHit extends BlockedHit {
  readonly startedAt: number;
}

export type Unsubscribe = () => void;

export interface Snapshot {
  readonly state: AppState;
  readonly revision: number;
  readonly storage: Storage;
}

export const fixedNowVar = "COMPANION_FIXED_NOW";

export const parseFixedNow = (raw: string | undefined): number | undefined => {
  if (raw === undefined) return undefined;
  const at = Date.parse(raw);
  return Number.isNaN(at) ? undefined : at;
};

export interface CompanionApi {
  readonly fixedNow: number | undefined;
  readonly loadSnapshot: () => Promise<Snapshot>;
  readonly send: (envelope: Envelope) => void;
  readonly clearData: () => void;
  readonly onStateChange: (listener: (snapshot: Snapshot) => void) => Unsubscribe;
  readonly onCommand: (listener: (command: ShellCommand) => void) => Unsubscribe;
  readonly onBlocked: (listener: (hit: SessionHit) => void) => Unsubscribe;
  readonly getProtection: () => Promise<Watcher>;
  readonly onProtection: (listener: (watcher: Watcher) => void) => Unsubscribe;
  readonly openMini: () => void;
  readonly closeMini: () => void;
  readonly showReview: () => void;
  readonly setAlwaysOnTop: (onTop: boolean) => void;
  readonly saveCsv: (text: string) => Promise<boolean>;
  readonly getOpenAtLogin: () => Promise<boolean>;
  readonly setOpenAtLogin: (on: boolean) => Promise<boolean>;
  readonly log: (entry: LogEntry) => void;
}

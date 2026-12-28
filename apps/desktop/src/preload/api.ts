import type { BlockedHit } from "@pomodoro/core/blocking";
import type { Envelope } from "@pomodoro/core/intent";
import type { AppState } from "@pomodoro/core/model";

export const channels = {
  load: "state:load",
  snapshot: "state:snapshot",
  send: "state:send",
  save: "state:save",
  changed: "state:changed",
  clear: "state:clear",
  command: "shell:command",
  blocked: "shell:blocked",
  notify: "shell:notify",
  openMini: "shell:open-mini",
  closeMini: "shell:close-mini",
  showReview: "shell:show-review",
  alwaysOnTop: "shell:always-on-top",
  saveCsv: "shell:save-csv",
  getOpenAtLogin: "shell:get-open-at-login",
  setOpenAtLogin: "shell:set-open-at-login",
  log: "shell:log",
} as const;

export type LogLevel = "Debug" | "Info" | "Warn" | "Error" | "Fatal";

export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly annotations: Readonly<Record<string, string>>;
}

export interface ShellNotice {
  readonly title: string;
  readonly body: string;
  readonly silent: boolean;
}

export type ShellCommand =
  | { readonly kind: "start" }
  | { readonly kind: "toggle" }
  | { readonly kind: "skip" }
  | { readonly kind: "review" }
  | { readonly kind: "settle" }
  | { readonly kind: "pauseFocus"; readonly at: number };

export type Unsubscribe = () => void;

export interface Snapshot {
  readonly state: AppState;
  readonly revision: number;
}

export const fixedNowVar = "COMPANION_FIXED_NOW";

export const parseFixedNow = (raw: string | undefined): number | undefined => {
  if (raw === undefined) return undefined;
  const at = Date.parse(raw);
  return Number.isNaN(at) ? undefined : at;
};

export interface CompanionApi {
  readonly fixedNow: number | undefined;
  readonly loadState: () => Promise<AppState>;
  readonly loadSnapshot: () => Promise<Snapshot>;
  readonly send: (envelope: Envelope) => void;
  readonly saveState: (state: AppState) => void;
  readonly clearData: () => void;
  readonly onStateChange: (listener: (snapshot: Snapshot) => void) => Unsubscribe;
  readonly onCommand: (listener: (command: ShellCommand) => void) => Unsubscribe;
  readonly onBlocked: (listener: (hit: BlockedHit) => void) => Unsubscribe;
  readonly notify: (notice: ShellNotice) => void;
  readonly openMini: () => void;
  readonly closeMini: () => void;
  readonly showReview: () => void;
  readonly setAlwaysOnTop: (onTop: boolean) => void;
  readonly saveCsv: (text: string) => Promise<boolean>;
  readonly getOpenAtLogin: () => Promise<boolean>;
  readonly setOpenAtLogin: (on: boolean) => Promise<boolean>;
  readonly log: (entry: LogEntry) => void;
}

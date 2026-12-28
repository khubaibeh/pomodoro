import { describe, expect, it } from "vite-plus/test";
import { initialState, minute } from "../model/model.ts";
import { startBreak, startFocus } from "../timer/timer.ts";
import { isProtecting, matchBlocked } from "./blocking.ts";

const t0 = new Date(2026, 11, 28, 9, 0).getTime();

const at = (offset: number) => ({ now: t0 + offset, newId: () => "id" });

describe("blocked apps", () => {
  const blocked = { social: true, shorts: true, messages: false };

  it("matches by process or window title", () => {
    expect(matchBlocked({ process: "Instagram.exe", title: "" }, blocked)?.app).toBe("Instagram");
    expect(
      matchBlocked({ process: "chrome.exe", title: "Home / X - Google Chrome" }, blocked),
    ).toEqual({
      category: "social",
      app: "X",
    });
    expect(
      matchBlocked(
        { process: "msedge.exe", title: "cats #shorts - YouTube Shorts - Edge" },
        blocked,
      )?.category,
    ).toBe("shorts");
  });

  it("skips categories that are off and plain windows", () => {
    expect(matchBlocked({ process: "WhatsApp.exe", title: "WhatsApp" }, blocked)).toBeUndefined();
    expect(
      matchBlocked({ process: "Code.exe", title: "timer.ts - pomodoro" }, blocked),
    ).toBeUndefined();
  });

  it("protects only a running focus with a blocked category", () => {
    expect(isProtecting(startFocus(initialState, at(0)))).toBe(true);
    expect(isProtecting(startBreak(initialState, at(0)))).toBe(false);
    const open = { ...initialState.settings.blocked, social: false, shorts: false };
    const off = { ...initialState, settings: { ...initialState.settings, blocked: open } };
    expect(isProtecting(startFocus(off, at(minute)))).toBe(false);
  });
});

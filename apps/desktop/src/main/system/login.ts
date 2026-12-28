import { Effect } from "effect";
import { app } from "electron";

export const openAtLogin = Effect.sync(
  () => app.isPackaged && app.getLoginItemSettings().openAtLogin,
);

export const setOpenAtLogin = (on: boolean) =>
  Effect.sync(() => {
    if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: on });
  }).pipe(Effect.andThen(openAtLogin));

import { Effect, Option, Schema } from "effect";
import { app, BrowserWindow, nativeImage } from "electron";
import * as NodePath from "node:path";
import { markPng } from "../status/icon.ts";
import type { Bounds } from "./bounds.ts";

export class RendererLoadError extends Schema.TaggedError<
  RendererLoadError,
  { readonly brand: unique symbol }
>()("RendererLoadError", { cause: Schema.Defect() }) {}

export type Route = "main" | "mini";

const icon = () => nativeImage.createFromBuffer(markPng(64, { tone: "brand", filled: 0 }));

const webPreferences = () => ({
  preload: NodePath.join(app.getAppPath(), "dist", "preload", "preload.cjs"),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
});

export const makeMainWindow = (bounds: Option.Option<Bounds>) => {
  const window = new BrowserWindow({
    width: 1120,
    height: 720,
    ...Option.match(bounds, {
      onNone: () => ({}),
      onSome: ({ x, y, width, height }) => ({ x, y, width, height }),
    }),
    minWidth: 760,
    minHeight: 560,
    title: "Companion",
    autoHideMenuBar: true,
    show: false,
    icon: icon(),
    webPreferences: {
      ...webPreferences(),
      autoplayPolicy: "no-user-gesture-required",
    },
  });
  if (Option.exists(bounds, (saved) => saved.maximized)) window.maximize();
  return window;
};

export const makeMiniWindow = () =>
  new BrowserWindow({
    width: 360,
    height: 96,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    frame: false,
    alwaysOnTop: true,
    title: "Companion",
    icon: icon(),
    show: false,
    webPreferences: webPreferences(),
  });

export const loadRenderer = (window: BrowserWindow, devUrl: Option.Option<URL>, route: Route) =>
  Effect.tryPromise({
    try: () => {
      const hash = route === "mini" ? "/mini" : "";
      return Option.match(devUrl, {
        onNone: () =>
          window.loadFile(NodePath.join(app.getAppPath(), "dist", "renderer", "index.html"), {
            hash,
          }),
        onSome: (url) => window.loadURL(new URL(`#${hash}`, url).href),
      });
    },
    catch: (cause) => new RendererLoadError({ cause }),
  }).pipe(Effect.andThen(Effect.sync(() => window.show())));

export const closedWindow = (window: BrowserWindow) =>
  Effect.callback<void>((resume) => {
    if (window.isDestroyed()) return resume(Effect.void);
    const closed = () => resume(Effect.void);
    window.once("closed", closed);
    return Effect.sync(() => {
      if (!window.isDestroyed()) window.removeListener("closed", closed);
    });
  });

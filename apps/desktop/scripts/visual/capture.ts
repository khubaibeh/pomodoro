import { encodeAppStateJson, type AppState } from "@pomodoro/core/model";
import { Effect, Option } from "effect";
import type * as Scope from "effect/Scope";
import { createRequire } from "node:module";
import * as NodePath from "node:path";
import * as NodeUrl from "node:url";
import { appDir, miniTarget, type Running } from "../e2e/harness/app.ts";
import { type Page, connectPage } from "../e2e/harness/cdp.ts";
import { CheckError, waitFor } from "../e2e/harness/check.ts";
import { inMain } from "../e2e/harness/page.ts";
import type { Pair } from "./pairs.ts";

export const designsDir = NodePath.resolve(appDir, "..", "..", "designs");

export interface Size {
  readonly width: number;
  readonly height: number;
}

const fontCss = NodeUrl.pathToFileURL(
  createRequire(import.meta.url).resolve("@fontsource-variable/inter/index.css"),
).href;

const settleMs = 700;

const truthy = (page: Page, expression: string) =>
  page.evaluate(expression).pipe(
    Effect.map((value) => (value === true ? Option.some(true) : Option.none())),
    Effect.orElseSucceed(() => Option.none<boolean>()),
  );

const prepare = (page: Page, size: Size) =>
  Effect.gen(function* () {
    yield* page.send("Emulation.setDeviceMetricsOverride", {
      ...size,
      deviceScaleFactor: 1,
      mobile: false,
    });
    yield* page.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-reduced-motion", value: "reduce" },
        { name: "prefers-color-scheme", value: "light" },
      ],
    });
  });

const fontsReady = (page: Page) =>
  page.evaluate(
    `document.fonts.load('16px "Inter Variable"').then(() => document.fonts.ready).then(() => true)`,
  );

const settled = (page: Page) =>
  Effect.gen(function* () {
    yield* fontsReady(page);
    yield* Effect.sleep(settleMs);
    return yield* page.screenshot;
  });

const windowScript = `new Promise((resolve) => {
  const { BrowserWindow } = require("electron");
  const window = new BrowserWindow({ show: false, width: 1120, height: 720, useContentSize: true, webPreferences: { offscreen: true } });
  globalThis.visualDesign = window;
  window.loadURL("about:blank").then(() => resolve(true));
})`;

export const openDesigns = (running: Running): Effect.Effect<Page, unknown, Scope.Scope> =>
  Effect.gen(function* () {
    const node = yield* running.mainProcess;
    yield* Effect.acquireRelease(inMain(node, windowScript), () =>
      inMain(node, "globalThis.visualDesign?.destroy()").pipe(Effect.ignore),
    );
    const url = yield* waitFor(
      "the design window opens",
      Effect.map(running.targets, (all) =>
        Option.fromNullishOr(
          all.find((target) => target.type === "page" && target.url === "about:blank")
            ?.webSocketDebuggerUrl,
        ),
      ),
    );
    const page = yield* connectPage(url);
    yield* page.send("Page.enable");
    yield* page.send("Network.enable");
    yield* page.send("Network.setBlockedURLs", { urls: ["*cdn.jsdelivr.net*"] });
    return page;
  });

export const shootDesign = (page: Page, design: string, size: Size) =>
  Effect.gen(function* () {
    yield* prepare(page, size);
    const url = NodeUrl.pathToFileURL(NodePath.join(designsDir, design)).href;
    yield* page.send("Page.navigate", { url });
    yield* waitFor(
      `the design ${design} renders`,
      truthy(
        page,
        `location.href === ${JSON.stringify(url)} && document.readyState === "complete" && document.body.childElementCount > 0`,
      ),
    );
    yield* page.evaluate(
      `new Promise((resolve) => { const link = document.createElement("link"); link.rel = "stylesheet"; link.href = ${JSON.stringify(fontCss)}; link.onload = () => resolve(true); link.onerror = () => resolve(false); document.head.append(link); })`,
    );
    return yield* settled(page);
  });

const reload = (page: Page, route: string) =>
  Effect.gen(function* () {
    yield* page.evaluate(
      `window.visualStale = true; location.hash = ${JSON.stringify(`#/${route}`)}; location.reload()`,
    );
    yield* waitFor(
      "the app reloads",
      truthy(
        page,
        `window.visualStale !== true && document.readyState === "complete" && typeof window.companion?.loadState === "function" && document.querySelector("main") !== null`,
      ),
    );
  });

const loadState = (running: Running, state: AppState, route: string) =>
  Effect.gen(function* () {
    yield* running.main.evaluate(
      `window.companion.saveState(JSON.parse(${JSON.stringify(encodeAppStateJson(state))}))`,
    );
    yield* reload(running.main, route);
  });

const shootMini = (running: Running, size: Size) =>
  Effect.gen(function* () {
    yield* running.main.evaluate("window.companion.openMini()");
    const url = yield* waitFor(
      "the mini view opens",
      Effect.map(running.targets, (all) =>
        Option.flatMap(miniTarget(all), (target) =>
          Option.fromNullishOr(target.webSocketDebuggerUrl),
        ),
      ),
    );
    const page = yield* connectPage(url);
    yield* prepare(page, size);
    yield* waitFor(
      "the mini view renders",
      truthy(page, `document.readyState === "complete" && document.body.childElementCount > 0`),
    );
    const png = yield* settled(page);
    yield* running.main.evaluate("window.companion.closeMini()");
    yield* waitFor(
      "the mini view closes",
      Effect.map(running.targets, (all) =>
        Option.isNone(miniTarget(all)) ? Option.some(true) : Option.none(),
      ),
    );
    return png;
  }).pipe(Effect.scoped);

export const shootApp = (running: Running, pair: Pair, state: AppState, size: Size) =>
  Effect.gen(function* () {
    yield* loadState(running, state, pair.route);
    if (pair.surface === "mini") return yield* shootMini(running, size);
    yield* prepare(running.main, size);
    yield* fontsReady(running.main);
    yield* pair.drive(running.main);
    return yield* settled(running.main);
  });

export const frameSize = (html: string) =>
  Option.match(
    Option.fromNullishOr(/name="frame" content="width=(\d+), height=(\d+)"/.exec(html)),
    {
      onNone: () => Effect.fail(new CheckError({ message: "The design has no frame size" })),
      onSome: ([, width, height]) =>
        Effect.succeed<Size>({ width: Number(width), height: Number(height) }),
    },
  );

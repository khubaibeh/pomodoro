import { contextBridge, ipcRenderer } from "electron";
import { type CompanionApi, channels, fixedNowVar, parseFixedNow } from "./api.ts";

const listen =
  <A>(channel: string) =>
  (listener: (value: A) => void) => {
    const handle = (_event: Electron.IpcRendererEvent, value: A) => listener(value);
    ipcRenderer.on(channel, handle);
    return () => {
      ipcRenderer.off(channel, handle);
    };
  };

const api: CompanionApi = {
  fixedNow: parseFixedNow(process.env[fixedNowVar]),
  loadSnapshot: () => ipcRenderer.invoke(channels.snapshot),
  send: (envelope) => ipcRenderer.send(channels.send, envelope),
  clearData: () => ipcRenderer.send(channels.clear),
  onStateChange: listen(channels.changed),
  onCommand: listen(channels.command),
  onBlocked: listen(channels.blocked),
  getProtection: () => ipcRenderer.invoke(channels.getProtection),
  onProtection: listen(channels.protection),
  openMini: () => ipcRenderer.send(channels.openMini),
  closeMini: () => ipcRenderer.send(channels.closeMini),
  showReview: () => ipcRenderer.send(channels.showReview),
  setAlwaysOnTop: (onTop) => ipcRenderer.send(channels.alwaysOnTop, onTop),
  saveCsv: (text) => ipcRenderer.invoke(channels.saveCsv, text),
  getOpenAtLogin: () => ipcRenderer.invoke(channels.getOpenAtLogin),
  setOpenAtLogin: (on) => ipcRenderer.invoke(channels.setOpenAtLogin, on),
  log: (entry) => ipcRenderer.send(channels.log, entry),
};

contextBridge.exposeInMainWorld("companion", api);

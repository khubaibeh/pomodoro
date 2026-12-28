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
  loadState: () => ipcRenderer.invoke(channels.load),
  loadSnapshot: () => ipcRenderer.invoke(channels.snapshot),
  send: (envelope) => ipcRenderer.send(channels.send, envelope),
  saveState: (state) => ipcRenderer.send(channels.save, state),
  clearData: () => ipcRenderer.send(channels.clear),
  onStateChange: listen(channels.changed),
  onCommand: listen(channels.command),
  onBlocked: listen(channels.blocked),
  notify: (notice) => ipcRenderer.send(channels.notify, notice),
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

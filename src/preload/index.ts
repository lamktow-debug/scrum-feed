import { contextBridge, ipcRenderer } from 'electron'
import type { Api, Progress, Settings } from '../shared/types.ts'

const api: Api = {
  loadProgress: () => ipcRenderer.invoke('progress:load'),
  saveProgress: (p: Progress) => ipcRenderer.invoke('progress:save', p),
  exportProgress: () => ipcRenderer.invoke('progress:export'),
  importProgress: () => ipcRenderer.invoke('progress:import'),
  chooseBackupDir: () => ipcRenderer.invoke('backup:chooseDir'),
  backupNow: () => ipcRenderer.invoke('backup:now'),
  openCardsFile: () => ipcRenderer.invoke('cards:openFile'),
  setLaunchAtLogin: (v: boolean) => ipcRenderer.invoke('app:launchAtLogin', v),
  syncReminders: (info: { due: number; settings: Settings }) => ipcRenderer.send('reminders:sync', info),
  onNavigate: (cb) => {
    const h = (_: unknown, route: string) => cb(route)
    ipcRenderer.on('navigate', h)
    return () => ipcRenderer.removeListener('navigate', h)
  }
}
contextBridge.exposeInMainWorld('api', api)

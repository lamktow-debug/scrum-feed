import { app, BrowserWindow, Menu, Notification, Tray, dialog, ipcMain, nativeImage, nativeTheme } from 'electron'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { parseProgress } from '../shared/progress.ts'
import { emptyProgress, type Progress, type Settings } from '../shared/types.ts'

const here = dirname(fileURLToPath(import.meta.url))

// Cho phép e2e / chạy thử dùng thư mục dữ liệu riêng
if (process.env.SCRUM_FEED_USER_DATA) app.setPath('userData', process.env.SCRUM_FEED_USER_DATA)

let win: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false

const progressPath = () => join(app.getPath('userData'), 'progress.json')
const notifyPath = () => join(app.getPath('userData'), 'notify-state.json')

// ---------- Lưu trữ ----------
function atomicWrite(path: string, data: string): void {
  mkdirSync(join(path, '..'), { recursive: true })
  const tmp = path + '.tmp'
  writeFileSync(tmp, data, 'utf8')
  renameSync(tmp, path)
}

function loadProgress(): Progress {
  try {
    const p = parseProgress(JSON.parse(readFileSync(progressPath(), 'utf8')))
    if (p) return p
  } catch {
    /* chưa có file hoặc hỏng: bắt đầu mới */
  }
  return emptyProgress()
}

ipcMain.handle('progress:load', () => loadProgress())
ipcMain.handle('progress:save', (_e, p: Progress) => {
  if (parseProgress(p)) {
    atomicWrite(progressPath(), JSON.stringify(p))
    maybeBackup(p)
  }
})

// ---------- Sao lưu tự động (mỗi ngày một file, giữ 30 file gần nhất) ----------
const BACKUP_RE = /^scrum-feed-\d{4}-\d{2}-\d{2}\.json$/
let lastBackupAt = 0
function doBackup(p: Progress): { ok: boolean; path?: string; error?: string } {
  const dir = p.settings.backupDir
  if (!dir) return { ok: false, error: 'Chưa chọn thư mục' }
  try {
    mkdirSync(dir, { recursive: true })
    const file = join(dir, `scrum-feed-${today()}.json`)
    atomicWrite(file, JSON.stringify(p, null, 2))
    const olds = readdirSync(dir).filter((f) => BACKUP_RE.test(f)).sort()
    for (const f of olds.slice(0, Math.max(0, olds.length - 30))) unlinkSync(join(dir, f))
    lastBackupAt = Date.now()
    return { ok: true, path: file }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
function maybeBackup(p: Progress): void {
  if (p.settings.backupEnabled && p.settings.backupDir && Date.now() - lastBackupAt > 10 * 60_000) doBackup(p)
}
ipcMain.handle('backup:chooseDir', async () => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openDirectory', 'createDirectory'] })
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0]
})
ipcMain.handle('backup:now', () => doBackup(loadProgress()))
ipcMain.handle('progress:export', async () => {
  const r = await dialog.showSaveDialog(win!, { defaultPath: 'scrum-feed-tien-do.json', filters: [{ name: 'JSON', extensions: ['json'] }] })
  if (r.canceled || !r.filePath) return { ok: false }
  writeFileSync(r.filePath, JSON.stringify(loadProgress(), null, 2), 'utf8')
  return { ok: true, path: r.filePath }
})
ipcMain.handle('progress:import', async () => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] })
  if (r.canceled || !r.filePaths[0]) return { ok: false }
  try {
    const p = parseProgress(JSON.parse(readFileSync(r.filePaths[0], 'utf8')))
    if (!p) return { ok: false, error: 'File không phải tiến độ của Scrum Feed.' }
    atomicWrite(progressPath(), JSON.stringify(p))
    return { ok: true, progress: p }
  } catch {
    return { ok: false, error: 'Không đọc được file.' }
  }
})
ipcMain.handle('cards:openFile', async () => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'Bộ thẻ', extensions: ['json', 'md', 'markdown', 'txt'] }] })
  if (r.canceled || !r.filePaths[0]) return { ok: false }
  try {
    return { ok: true, name: r.filePaths[0].split(/[\\/]/).pop(), text: readFileSync(r.filePaths[0], 'utf8') }
  } catch {
    return { ok: false }
  }
})
ipcMain.handle('app:launchAtLogin', (_e, v: boolean) => {
  app.setLoginItemSettings({ openAtLogin: !!v })
})

// ---------- Thông báo ----------
interface NotifyState {
  timesDate: string | null
  timesDone: string[]
  thresholdDate: string | null
  lastThresholdCheck: number
}
let sync: { due: number; settings: Settings } | null = null

function readNotify(): NotifyState {
  try {
    return JSON.parse(readFileSync(notifyPath(), 'utf8'))
  } catch {
    return { timesDate: null, timesDone: [], thresholdDate: null, lastThresholdCheck: 0 }
  }
}
const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function notify(title: string, body: string): void {
  if (!Notification.isSupported()) return
  const n = new Notification({ title, body, silent: true })
  n.on('click', () => showWindow('review'))
  n.show()
}

function showWindow(route?: string): void {
  if (!win) createWindow()
  win!.show()
  win!.focus()
  if (route) win!.webContents.send('navigate', route)
}

function checkReminders(now = new Date()): void {
  if (!sync || !sync.settings.notifyEnabled) return
  const st = readNotify()
  const t = today(now)
  if (st.timesDate !== t) {
    st.timesDate = t
    st.timesDone = []
  }
  const minutes = now.getHours() * 60 + now.getMinutes()
  let changed = false
  for (const slot of sync.settings.notifyTimes) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(slot)
    if (!m) continue
    const at = Number(m[1]) * 60 + Number(m[2])
    if (minutes >= at && minutes < at + 30 && !st.timesDone.includes(slot)) {
      st.timesDone.push(slot)
      changed = true
      notify('Scrum Feed', sync.due > 0 ? `Có ${sync.due} thẻ đến hạn. Ôn nhanh vài phút nhé.` : 'Đến giờ học Scrum. Lướt vài thẻ, 3 phút thôi.')
    }
  }
  if (now.getTime() - st.lastThresholdCheck >= 3_600_000) {
    st.lastThresholdCheck = now.getTime()
    changed = true
    if (sync.due >= sync.settings.notifyDueThreshold && st.thresholdDate !== t) {
      st.thresholdDate = t
      notify('Scrum Feed', `Đang có ${sync.due} thẻ đến hạn ôn.`)
    }
  }
  if (changed) atomicWrite(notifyPath(), JSON.stringify(st))
}
ipcMain.on('reminders:sync', (_e, info: { due: number; settings: Settings }) => {
  sync = info
})

// ---------- Cửa sổ / Tray ----------
function createWindow(): void {
  win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 900,
    minHeight: 560,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0B0B0C' : '#FFFFFF',
    title: 'Scrum Feed',
    ...(process.platform !== 'darwin' ? { icon: join(app.isPackaged ? process.resourcesPath : app.getAppPath(), 'assets', 'icon-1024.png') } : {}),
    // Thanh tiêu đề hòa vào app: nút đóng/thu nhỏ/phóng to nằm trong thanh trên của giao diện
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hidden' as const, trafficLightPosition: { x: 12, y: 20 } } : { autoHideMenuBar: true }),
    webPreferences: {
      preload: join(here, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.once('ready-to-show', () => win!.show())
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      win!.hide()
    }
  })
  win.on('closed', () => (win = null))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(here, '../renderer/index.html'), process.env.SCRUM_FEED_USER_DATA ? { query: { e2e: '1' } } : undefined)
}

function createTray(): void {
  const dir = app.isPackaged ? join(process.resourcesPath, 'assets') : join(app.getAppPath(), 'assets')
  const isMac = process.platform === 'darwin'
  // macOS: ảnh template đơn sắc theo menu bar. Windows/Linux: dùng icon màu của app, thu nhỏ.
  const file = join(dir, isMac ? 'trayTemplate.png' : 'icon-1024.png')
  let img = existsSync(file) ? nativeImage.createFromPath(file) : nativeImage.createEmpty()
  if (isMac) img.setTemplateImage(true)
  else if (!img.isEmpty()) img = img.resize({ width: 16, height: 16 })
  tray = new Tray(img)
  tray.setToolTip('Scrum Feed')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Mở Scrum Feed', click: () => showWindow() },
      { label: 'Ôn hôm nay', click: () => showWindow('review') },
      { type: 'separator' },
      { label: 'Thoát', click: () => app.quit() }
    ])
  )
  tray.on('click', () => showWindow())
}

const lock = app.requestSingleInstanceLock()
if (!lock) app.quit()
else {
  app.on('second-instance', () => showWindow())
  app.whenReady().then(() => {
    if (!app.isPackaged) app.dock?.setIcon(join(app.getAppPath(), 'assets/icon-1024.png'))
    createWindow()
    createTray()
    setInterval(() => checkReminders(), 30_000)
  })
  app.on('before-quit', () => (quitting = true))
  app.on('activate', () => showWindow())
  app.on('window-all-closed', () => {
    /* ở lại trong menu bar */
  })
}

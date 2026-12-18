import { test, expect, _electron as electron } from '@playwright/test'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dataDir = mkdtempSync(join(tmpdir(), 'sf-e2e-menubar-'))

test('đóng cửa sổ thì app ẩn xuống menu bar và mở lại được; nhắc giờ cố định phát thông báo', async () => {
  const app = await electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: dataDir } })
  const page = await app.firstWindow()
  await page.waitForSelector('[data-testid=feed]')

  // Ghi lại các lần Notification.show() ở tiến trình chính
  await app.evaluate(({ Notification }) => {
    const g = globalThis as unknown as { __shown: string[] }
    g.__shown = []
    const orig = Notification.prototype.show
    Notification.prototype.show = function () {
      g.__shown.push((this as unknown as { body: string }).body)
      return orig.call(this)
    }
  })

  // Đặt giờ nhắc = bây giờ; main kiểm tra mỗi 30 giây
  const now = new Date()
  const slot = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  await page.evaluate((s) => {
    const st = (window as unknown as { __app: { getState: () => { updateSettings: (p: object) => void } } }).__app.getState()
    st.updateSettings({ notifyEnabled: true, notifyTimes: [s] })
  }, slot)
  await expect
    .poll(async () => app.evaluate(() => (globalThis as unknown as { __shown: string[] }).__shown.length), { timeout: 45000, intervals: [2000] })
    .toBeGreaterThan(0)
  const state = JSON.parse(readFileSync(join(dataDir, 'notify-state.json'), 'utf8'))
  expect(state.timesDone).toContain(slot)

  // Đóng cửa sổ: app vẫn chạy, cửa sổ chỉ ẩn
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
  await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible())).toBe(false)
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1)
  // Mở lại như khi bấm icon Dock / Tray
  await app.evaluate(({ app: a }) => a.emit('activate'))
  await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible())).toBe(true)
  expect(existsSync(join(dataDir, 'progress.json'))).toBe(true)
  await app.evaluate(({ app: a }) => a.quit())
})

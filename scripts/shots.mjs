// Chụp ảnh các màn của app Electron thật để kiểm tra bằng mắt (dùng dữ liệu tạm).
import { _electron as electron } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = 'build/shots'
const app = await electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: mkdtempSync(join(tmpdir(), 'sf-')) } })
const page = await app.firstWindow()
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 800))
await page.waitForSelector('[data-testid=feed]', { timeout: 20000 })
const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}.png` }); console.log('shot', name) }
const nav = async (label) => { await page.getByRole('button', { name: label, exact: true }).first().click(); await page.waitForTimeout(400) }
const step = async (name, fn) => { try { await fn() } catch (e) { console.log('STEP FAIL', name, String(e).split('\n')[0]) } }

await step('feed', async () => { await shot('01-feed') })
await step('quiz', async () => {
  for (let i = 0; i < 30; i++) {
    const n = await page.locator('[data-testid=card][data-type=quiz], [data-testid=card][data-type=scenario]').count()
    const active = await page.evaluate(() => document.querySelector('[data-item]') && 0)
    await page.keyboard.press('j'); await page.waitForTimeout(250)
    const vis = page.locator('[data-testid=option]:visible').first()
    if (await vis.isVisible().catch(() => false)) { const box = await vis.boundingBox(); if (box && box.y > 0 && box.y < 700) break }
  }
  await page.keyboard.press('1'); await shot('02-quiz-answered')
})
await step('pdf', async () => { await page.locator('[data-testid=open-source]:visible').first().click(); await page.waitForTimeout(2500); await shot('03-pdf-highlight') })
await step('close pdf', async () => { await page.getByTestId('pdf-close').click(); await page.waitForTimeout(500) })
for (const [label, name] of [['Bảng học', '04-board'], ['Backlog', '05-backlog'], ['Timeline', '06-timeline'], ['Tốc độ học', '07-pace'], ['Bản đồ', '08-map'], ['Kiểm tra', '09-exam'], ['Cài đặt', '10-settings']]) await step(name, async () => { await nav(label); await shot(name) })
await step('dialog', async () => { await page.getByTestId('open-appearance').click(); await shot('11-dialog-preset'); await page.getByRole('button', { name: 'Tùy chỉnh từng phần' }).click(); await page.getByTestId('accent-rose').click(); await shot('12-dialog-custom') })
await step('apply dark', async () => { await page.getByRole('radiogroup', { name: 'Chế độ sáng tối' }).getByRole('radio', { name: 'Tối' }).click(); await page.getByTestId('appearance-save').click(); await nav('Feed'); await shot('13-dark-feed') })
await step('collapse', async () => { await page.keyboard.press('Meta+b'); await shot('14-collapsed') })
await app.close()

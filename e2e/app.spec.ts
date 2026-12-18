import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

type Q = { id: string; type: string; source?: { quote: string } }
const cards: Q[] = readdirSync('src/content')
  .filter((f) => f.endsWith('.json') && f !== 'concepts.json')
  .flatMap((f) => JSON.parse(readFileSync(join('src/content', f), 'utf8')) as Q[])
const quizId = cards.find((c) => c.type === 'quiz')?.id ?? cards.find((c) => c.type === 'scenario')!.id
const outsideId = cards.find((c) => c.type === 'outside')!.id
const conceptIds = cards.filter((c) => c.type === 'concept' && c.source).slice(0, 3).map((c) => c.id)

const dataDir = mkdtempSync(join(tmpdir(), 'sf-e2e-'))
const launch = () => electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: dataDir } })
const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/[‐‑‒–—―−]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, '')

let app: ElectronApplication
let page: Page
const show = (ids: string[]) =>
  page.evaluate((x) => {
    const s = (window as unknown as { __app: { getState: () => { startFeed: (k: unknown) => void; setRoute: (r: string) => void } } }).__app.getState()
    s.startFeed({ kind: 'cards', ids: x })
  }, ids)

test.beforeAll(async () => {
  app = await launch()
  page = await app.firstWindow()
  await page.waitForSelector('[data-testid=feed]')
})
test.afterAll(async () => {
  await app?.close()
})

test('a) mở app: panel PDF đang đóng', async () => {
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'false')
})

test('b,c) trả lời câu có nguồn, mở sách: highlight đúng dòng, trong khung nhìn, và KHÔNG tự biến mất', async () => {
  await show([quizId])
  await expect(page.locator('[data-testid=option]').first()).toBeVisible()
  await page.locator('[data-testid=option]').first().click()
  const btn = page.getByTestId('open-source').first()
  await expect(btn).toBeVisible()
  const quote = (await btn.getAttribute('data-quote'))!
  await btn.click()
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'true')
  const hl = page.locator('.pdf-hl').first()
  await expect(hl).toBeAttached({ timeout: 15000 })
  await page.waitForTimeout(1200) // đợi cuộn mượt xong
  const inView = await page.evaluate(() => {
    const sc = document.querySelector('[data-testid=pdf-scroll]')!.getBoundingClientRect()
    const r = document.querySelector('.pdf-hl')!.getBoundingClientRect()
    return r.width > 0 && r.top >= sc.top - 1 && r.bottom <= sc.bottom + 1
  })
  expect(inView).toBe(true)
  const hlText = await page.evaluate(() => {
    const rects = [...document.querySelectorAll('.pdf-hl')].map((e) => e.getBoundingClientRect())
    const spans = [...document.querySelectorAll('.pdf-page .textLayer span')] as HTMLElement[]
    return spans
      .filter((sp) => {
        const b = sp.getBoundingClientRect()
        return rects.some((r) => b.left < r.right && b.right > r.left && b.top < r.bottom - 2 && b.bottom > r.top + 2)
      })
      .map((sp) => sp.textContent ?? '')
      .join('')
  })
  const q = norm(quote)
  expect(norm(hlText)).toContain(q.slice(0, Math.min(40, q.length)))
  // highlight được giữ nguyên (không tự mờ)
  await page.waitForTimeout(6500)
  expect(await page.locator('.pdf-hl').count()).toBeGreaterThan(0)
  expect(await page.locator('.pdf-hl-group.fade').count()).toBe(0)
  // sang câu khác thì thay bằng highlight mới (chỉ còn một nhóm)
  const before = await page.getByTestId('pdf-highlight').first().getAttribute('data-text')
  await page.evaluate(() => {
    const g = (window as unknown as { __app: { getState: () => { openSource: (s: { page: number; quote: string }) => void } } }).__app.getState()
    g.openSource({ page: 6, quote: 'Developers là những cá nhân trong Scrum Team cam kết tạo ra mọi thành phần của một Increment' })
  })
  await expect.poll(async () => page.getByTestId('pdf-highlight').first().getAttribute('data-text'), { timeout: 15000 }).not.toBe(before)
  expect(await page.getByTestId('pdf-highlight').count()).toBe(1)
  // đóng panel thì highlight biến mất; mở lại bằng nút sách thì không còn highlight cũ
  await page.getByTestId('pdf-close').click()
  await expect(page.getByTestId('pdf-highlight')).toHaveCount(0)
  await page.keyboard.press('p')
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'true')
  await page.waitForTimeout(800)
  await expect(page.getByTestId('pdf-highlight')).toHaveCount(0)
})

test('d) bật Tự động mở: vuốt tới thẻ có nguồn thì panel tự mở', async () => {
  await page.getByTestId('pdf-close').click()
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'false')
  await page.getByTestId('autoopen-toggle').click()
  await show(conceptIds)
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'true', { timeout: 8000 })
})

test('d2) Tự động mở không lộ đáp án: câu hỏi chỉ mở sách sau khi trả lời', async () => {
  await page.getByTestId('pdf-close').click()
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'false')
  await show([quizId])
  await expect(page.locator('[data-testid=option]').first()).toBeVisible()
  await page.waitForTimeout(2000)
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'false')
  await page.locator('[data-testid=option]').first().click()
  await expect(page.getByTestId('pdf-panel')).toHaveAttribute('data-open', 'true', { timeout: 8000 })
  await expect(page.getByTestId('pdf-highlight').first()).toBeAttached({ timeout: 15000 })
})

test('e) thẻ ngoài sách không có nút PDF', async () => {
  await show([outsideId])
  const card = page.locator('[data-testid=card][data-type=outside]').first()
  await expect(card).toBeVisible()
  await expect(card.getByTestId('open-source')).toHaveCount(0)
})

test('5) khởi động lại: tiến độ còn nguyên', async () => {
  await show(conceptIds)
  await page.waitForTimeout(1500) // đủ thời gian xem thẻ + ghi file
  const before = await page.evaluate(() => Object.keys((window as unknown as { __app: { getState: () => { progress: { viewed: object } } } }).__app.getState().progress.viewed).length)
  expect(before).toBeGreaterThan(0)
  await page.waitForTimeout(600)
  await app.close()
  app = await launch()
  page = await app.firstWindow()
  await page.waitForSelector('[data-testid=feed]')
  const after = await page.evaluate(() => Object.keys((window as unknown as { __app: { getState: () => { progress: { viewed: object } } } }).__app.getState().progress.viewed).length)
  expect(after).toBe(before)
})

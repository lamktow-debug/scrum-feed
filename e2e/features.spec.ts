import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dataDir = mkdtempSync(join(tmpdir(), 'sf-feat-'))
const backupDir = mkdtempSync(join(tmpdir(), 'sf-bak-'))
let app: ElectronApplication
let page: Page
const nav = (label: string) => page.getByRole('button', { name: label, exact: true }).first().click()

test.beforeAll(async () => {
  app = await electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: dataDir } })
  page = await app.firstWindow()
  await page.waitForSelector('[data-testid=feed]')
})
test.afterAll(async () => {
  await app?.close()
})

test('#1 ⌘K tìm kiếm: gõ không dấu ra kết quả, Enter mở thẻ trong feed', async () => {
  await page.keyboard.press('Meta+k')
  await expect(page.getByTestId('search-dialog')).toBeVisible()
  await page.getByTestId('search-input').fill('huy sprint')
  await expect(page.getByTestId('search-results').locator('li').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('search-dialog')).toBeHidden()
  await expect(page.locator('[data-testid=card]').first()).toBeVisible()
})

test('#15 lọc feed theo loại thẻ: chỉ còn thẻ loại đã chọn', async () => {
  await nav('Feed')
  await page.getByTestId('filter-toggle').click()
  await page.getByTestId('filter-type-myth').click()
  await page.getByTestId('filter-apply').click()
  await expect(page.locator('[data-testid=card]').first()).toBeVisible()
  const types = await page.locator('[data-testid=card]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-type')))])
  expect(types).toEqual(['myth'])
})

test('#9 ghi chú trên thẻ: lưu và còn sau khi khởi động lại', async () => {
  await page.getByTestId('note-toggle').first().click()
  await page.getByTestId('note-input').fill('hỏi anh Nam về chỗ này')
  await page.waitForTimeout(800)
  await app.close()
  app = await electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: dataDir } })
  page = await app.firstWindow()
  await page.waitForSelector('[data-testid=feed]')
  const saved = JSON.parse(readFileSync(join(dataDir, 'progress.json'), 'utf8'))
  expect(Object.values(saved.notes)).toContain('hỏi anh Nam về chỗ này')
})

test('#16 chuẩn bị họp: chọn Daily Scrum rồi lướt thẻ chuẩn bị', async () => {
  await nav('Chuẩn bị họp')
  await page.getByTestId('meeting-daily').click()
  await expect(page.getByText('15 phút dành cho Developers', { exact: false })).toBeVisible()
  await page.getByTestId('meeting-start').click()
  await expect(page.locator('[data-testid=card]').first()).toBeVisible()
  expect(await page.locator('[data-testid=card]').count()).toBeGreaterThanOrEqual(5)
})

test('#24 tự đánh giá: chấm vài câu thì ra điểm và chỗ lệch', async () => {
  await nav('Team tôi')
  await page.getByTestId('assess-a-team-size-2').click()
  await page.getByTestId('assess-a-selfmanage-0').click()
  await expect(page.getByTestId('assess-summary')).toContainText('50%')
  await expect(page.getByTestId('assess-summary')).toContainText('Học:')
})

test('#33 sao lưu tự động: bật, chọn thư mục, sao lưu ngay tạo file', async () => {
  await nav('Cài đặt')
  await app.evaluate(({ dialog }, dir) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [dir] })) as typeof dialog.showOpenDialog
  }, backupDir)
  await page.getByTestId('backup-choose').click()
  await page.waitForTimeout(600)
  await page.getByTestId('backup-now').click()
  await expect.poll(() => readdirSync(backupDir).filter((f) => /^scrum-feed-\d{4}-\d{2}-\d{2}\.json$/.test(f)).length).toBe(1)
  const f = readdirSync(backupDir)[0]
  expect(existsSync(join(backupDir, f))).toBe(true)
  expect(JSON.parse(readFileSync(join(backupDir, f), 'utf8')).schemaVersion).toBe(1)
})

test('Ghi chú: trang Ghi chú liệt kê ghi chú đã viết', async () => {
  await nav('Feed')
  await page.getByTestId('note-toggle').first().click()
  await page.getByTestId('note-input').fill('ghi chú kiểm tra trang tổng hợp')
  await page.waitForTimeout(500)
  await nav('Ghi chú')
  await expect(page.getByTestId('notes-list')).toContainText('ghi chú kiểm tra trang tổng hợp')
})

test('Nhập bộ thẻ riêng: thẻ hợp lệ vào feed, thẻ sai bị chặn với lỗi rõ', async () => {
  await nav('Feed')
  const res = await page.evaluate(() => {
    const s = (window as unknown as { __app: { getState: () => { importUserCards: (r: unknown[]) => { added: number; errors: string[] }; startFeed: (k: unknown) => void } } }).__app.getState()
    const good = s.importUserCards([{ id: 'o-kanban-950', type: 'outside', conceptId: 'kanban', difficulty: 1, title: 'Thẻ riêng thử nghiệm', body: 'Nội dung thử.', example: 'Ví dụ ERP thử.' }])
    const bad = s.importUserCards([{ id: 'o-kanban-951', type: 'outside', conceptId: 'khong-co', difficulty: 1, title: 'x', body: 'y', example: 'z' }])
    s.startFeed({ kind: 'cards', ids: ['o-kanban-950'] })
    return { good, bad }
  })
  expect(res.good.added).toBe(1)
  expect(res.bad.added).toBe(0)
  expect(res.bad.errors[0]).toContain('khong-co')
  await expect(page.getByText('Thẻ riêng thử nghiệm')).toBeVisible()
})

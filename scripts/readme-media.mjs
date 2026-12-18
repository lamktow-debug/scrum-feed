// Tạo ảnh chụp và ảnh động (GIF) cho README từ app Electron thật.
// Chạy: npm run build && node scripts/readme-media.mjs
// Dữ liệu tiến độ là DỮ LIỆU MẪU được dựng tạm trong thư mục tạm, không đụng dữ liệu thật của bạn.
import { _electron as electron } from '@playwright/test'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const OUT = 'docs/screenshots'
const W = 1280, H = 800
const cards = readdirSync('src/content').filter((f) => f.endsWith('.json') && f !== 'concepts.json').flatMap((f) => JSON.parse(readFileSync(join('src/content', f), 'utf8')))
const quiz = cards.find((c) => c.id === 'q-cancel-sprint-001') ?? cards.find((c) => c.type === 'quiz')
const correctIdx = quiz.options.findIndex((o) => o.correct)

const app = await electron.launch({ args: ['.'], env: { ...process.env, SCRUM_FEED_USER_DATA: mkdtempSync(join(tmpdir(), 'sf-media-')) } })
const page = await app.firstWindow()
await app.evaluate(({ BrowserWindow, nativeTheme }, [w, h]) => { nativeTheme.themeSource = 'light'; BrowserWindow.getAllWindows()[0].setSize(w, h) }, [W, H])
await page.waitForSelector('[data-testid=feed]')
const nav = async (l) => { await page.getByRole('button', { name: l, exact: true }).first().click(); await page.waitForTimeout(600) }

// --- dữ liệu mẫu: trả lời nhiều thẻ để Bản đồ / Bảng học có số liệu ---
await page.evaluate(() => {
  const today = new Date(); const day = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  window.__seed = (list) => {
    const srs = {}, answers = [], daily = {}
    list.forEach((c, i) => {
      if (i % 3 === 2) return // chừa khoảng 1/3 chưa học
      const good = (i * 7) % 5 !== 0
      const interval = good ? [1, 3, 8, 15, 30][i % 5] : 1
      srs[c.id] = { ease: good ? 2.5 : 2.1, interval, reps: good ? 2 + (i % 3) : 0, due: day(-interval + (i % 4)), lapses: good ? 0 : 1, lastGrade: good ? 'good' : 'again', goodStreak: good ? 2 : 0 }
      answers.push({ t: Date.now() - (i % 20) * 86400000, cardId: c.id, conceptId: c.conceptId, grade: good ? 'good' : 'again' })
    })
    for (let n = 0; n < 14; n++) daily[day(n)] = 6 + ((n * 5) % 17)
    window.__app.setState((st) => ({ progress: { ...st.progress, srs, answers, daily, viewed: Object.fromEntries(list.map((c) => [c.id, 1])) } }))
  }
})
await page.evaluate((list) => window.__seed(list), cards.map((c) => ({ id: c.id, conceptId: c.conceptId })))
await page.waitForTimeout(500)

// --- ảnh chụp (thu nhỏ còn 1600px rộng) ---
const shot = async (name) => {
  await page.waitForTimeout(700)
  const buf = await page.screenshot()
  const b64 = await app.evaluate(({ nativeImage }, b64) => nativeImage.createFromBuffer(Buffer.from(b64, 'base64')).resize({ width: 1600, quality: 'best' }).toPNG().toString('base64'), buf.toString('base64'))
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(b64, 'base64'))
  console.log('ảnh', name)
}
const show = (ids) => page.evaluate((x) => window.__app.getState().startFeed({ kind: 'cards', ids: x }), ids)
const concept = cards.find((c) => c.id === 'c-sprint-planning-103') ?? cards.find((c) => c.type === 'concept')
await nav('Feed'); await show([concept.id]); await shot('01-feed')
await show([quiz.id]); await page.locator(`[data-testid=option][data-index="${correctIdx}"]`).click(); await page.waitForTimeout(400)
await page.getByTestId('open-source').first().click(); await page.waitForSelector('.pdf-hl', { timeout: 15000 }); await page.waitForTimeout(1800); await shot('02-quiz-pdf-highlight')
await page.getByTestId('pdf-close').click()
const myth = cards.find((c) => c.type === 'myth'); await show([myth.id]); await page.getByRole('button', { name: 'Bấm để xem sự thật' }).click(); await shot('03-hieu-lam')
await nav('Bản đồ'); await shot('04-ban-do')
await nav('Bảng học'); await shot('05-bang-hoc')
await nav('Chuẩn bị họp'); await page.getByTestId('meeting-planning').click(); await shot('06-chuan-bi-hop')
await nav('Team tôi'); for (const [id, r] of [['a-team-size', 2], ['a-po-one', 2], ['a-daily', 0], ['a-review', 1], ['a-dod', 0]]) await page.getByTestId(`assess-${id}-${r}`).click(); await shot('07-team-toi')
await page.keyboard.press('Meta+k'); await page.getByTestId('search-input').fill('huy sprint'); await shot('08-tim-kiem'); await page.keyboard.press('Escape')
await page.evaluate(() => window.__app.getState().updateSettings({ themeMode: 'dark' })); await page.waitForTimeout(800)
await nav('Feed'); await show([concept.id]); await shot('09-feed-toi')
await page.evaluate(() => window.__app.getState().updateSettings({ themeMode: 'light' })); await page.waitForTimeout(800)

// --- ảnh động ---
const GW = 880
const frames = []
const grab = async (delay) => {
  const buf = await page.screenshot()
  const raw = await app.evaluate(({ nativeImage }, [b64, w]) => { const im = nativeImage.createFromBuffer(Buffer.from(b64, 'base64')).resize({ width: w }); const s = im.getSize(); return { w: s.width, h: s.height, bmp: im.toBitmap().toString('base64') } }, [buf.toString('base64'), GW])
  frames.push({ ...raw, delay })
}
const burst = async (n, gap, delay) => { for (let i = 0; i < n; i++) { await grab(delay); await page.waitForTimeout(gap) } }
await nav('Feed'); await show([concept.id]); await page.waitForTimeout(900); await grab(160)
await show([quiz.id]); await page.waitForTimeout(700); await grab(150)
await page.locator(`[data-testid=option][data-index="${correctIdx}"]`).click(); await page.waitForTimeout(500); await grab(150)
await page.getByTestId('open-source').first().click(); await burst(8, 120, 12); await page.waitForTimeout(1200); await grab(200)
await page.getByTestId('pdf-close').click(); await page.waitForTimeout(600)
await page.keyboard.press('Meta+k'); await page.waitForTimeout(300); await grab(60)
for (const t of ['hu', 'huy sp', 'huy sprint']) { await page.getByTestId('search-input').fill(t); await page.waitForTimeout(250); await grab(t === 'huy sprint' ? 160 : 40) }
await page.keyboard.press('Escape')
for (const l of ['Bản đồ', 'Bảng học', 'Chuẩn bị họp']) { await nav(l); await page.waitForTimeout(500); await grab(l === 'Chuẩn bị họp' ? 140 : 110) }

// --- bộ mã hoá GIF: bảng màu thích nghi (median cut) tính trên toàn bộ khung, không phụ thuộc thư viện ---
const BITS = 6, SH = 8 - BITS
const binOf = (r, g, b) => ((r >> SH) << (2 * BITS)) | ((g >> SH) << BITS) | (b >> SH)
const counts = new Uint32Array(1 << (3 * BITS))
for (const f of frames) {
  f.px = Buffer.from(f.bmp, 'base64')
  for (let p = 0; p < f.px.length; p += 4) counts[binOf(f.px[p + 2], f.px[p + 1], f.px[p])]++
}
const binRGB = (bin) => [((bin >> (2 * BITS)) << SH) + (1 << (SH - 1)), (((bin >> BITS) & ((1 << BITS) - 1)) << SH) + (1 << (SH - 1)), ((bin & ((1 << BITS) - 1)) << SH) + (1 << (SH - 1))]
let boxes = [{ bins: [...counts.keys()].filter((i) => counts[i] > 0) }]
const stat = (box) => {
  let lo = [255, 255, 255], hi = [0, 0, 0], n = 0
  for (const bin of box.bins) { const c = binRGB(bin); n += counts[bin]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k]); hi[k] = Math.max(hi[k], c[k]) } }
  const ch = [0, 1, 2].reduce((m, k) => (hi[k] - lo[k] > hi[m] - lo[m] ? k : m), 0)
  return { n, range: hi[ch] - lo[ch], ch }
}
while (boxes.length < 256) {
  let best = -1, bs = 0
  boxes.forEach((bx, i) => { if (bx.bins.length < 2) return; const st = stat(bx); const score = st.range * Math.sqrt(st.n); if (score > bs) { bs = score; best = i } })
  if (best < 0) break
  const bx = boxes[best], { ch } = stat(bx)
  bx.bins.sort((x, y) => binRGB(x)[ch] - binRGB(y)[ch])
  const half = bx.bins.reduce((t, bin) => t + counts[bin], 0) / 2
  let acc = 0, cut = 1
  for (let i = 0; i < bx.bins.length - 1; i++) { acc += counts[bx.bins[i]]; cut = i + 1; if (acc >= half) break }
  boxes.splice(best, 1, { bins: bx.bins.slice(0, cut) }, { bins: bx.bins.slice(cut) })
}
const pal = boxes.map((bx) => { let r = 0, g = 0, b = 0, n = 0; for (const bin of bx.bins) { const c = binRGB(bin), w = counts[bin]; r += c[0] * w; g += c[1] * w; b += c[2] * w; n += w } return [Math.round(r / n), Math.round(g / n), Math.round(b / n)] })
while (pal.length < 256) pal.push([0, 0, 0])
// bảng tra: mỗi ô màu -> màu gần nhất trong bảng màu
const lut = new Uint8Array(counts.length)
for (const bin of counts.keys()) {
  if (!counts[bin]) continue
  const c = binRGB(bin); let bi = 0, bd = Infinity
  for (let i = 0; i < pal.length; i++) { const d = (pal[i][0] - c[0]) ** 2 + (pal[i][1] - c[1]) ** 2 + (pal[i][2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i } }
  lut[bin] = bi
}
const idxOf = (r, g, b) => lut[binOf(r, g, b)]
function lzw(indices) {
  const out = []; let cur = 0, nbits = 0
  const put = (code, size) => { cur |= code << nbits; nbits += size; while (nbits >= 8) { out.push(cur & 255); cur >>= 8; nbits -= 8 } }
  let size = 9, next = 258; let dict = new Map()
  put(256, size)
  let prefix = indices[0]
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]; const key = prefix * 256 + k
    const hit = dict.get(key)
    if (hit !== undefined) { prefix = hit; continue }
    put(prefix, size)
    if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++ }
    else { put(256, size); dict = new Map(); size = 9; next = 258 }
    prefix = k
  }
  put(prefix, size); put(257, size); if (nbits > 0) out.push(cur & 255)
  return out
}
const bytes = []
const u16 = (v) => bytes.push(v & 255, (v >> 8) & 255)
bytes.push(...Buffer.from('GIF89a')); u16(frames[0].w); u16(frames[0].h); bytes.push(0xf7, 0, 0)
for (const c of pal) bytes.push(...c)
bytes.push(0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0)
for (const f of frames) {
  const bmp = f.px; const idx = new Uint8Array(f.w * f.h)
  for (let i = 0, p = 0; i < idx.length; i++, p += 4) idx[i] = idxOf(bmp[p + 2], bmp[p + 1], bmp[p])
  bytes.push(0x21, 0xf9, 4, 0); u16(f.delay); bytes.push(0, 0)
  bytes.push(0x2c); u16(0); u16(0); u16(f.w); u16(f.h); bytes.push(0, 8)
  const data = lzw(idx)
  for (let i = 0; i < data.length; i += 255) { const chunk = data.slice(i, i + 255); bytes.push(chunk.length, ...chunk) }
  bytes.push(0)
}
bytes.push(0x3b)
writeFileSync(`${OUT}/demo.gif`, Buffer.from(bytes))
console.log('gif', frames.length, 'khung', Math.round(bytes.length / 1024), 'KB')
await app.close()

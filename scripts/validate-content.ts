// Kiểm tra kho nội dung. Dùng: npm run validate:content [-- --file quiz.json ...]
// Thoát mã != 0 nếu có lỗi. Với --file chỉ báo lỗi của file đó và bỏ qua kiểm tra số lượng.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { cardsFileSchema, conceptsFileSchema } from '../src/shared/schema.ts'
import { quoteInText } from '../src/shared/normalize.ts'

const DIR = 'src/content'
const args = process.argv.slice(2)
const only: string[] = []
for (let i = 0; i < args.length; i++) if (args[i] === '--file' && args[i + 1]) only.push(args[++i])

const errors: string[] = []
const err = (file: string, id: string, msg: string) => {
  if (only.length === 0 || only.includes(file)) errors.push(`[${file}] ${id}: ${msg}`)
}

if (!existsSync('build/pdf-pages.json')) {
  console.error('Thiếu build/pdf-pages.json. Chạy: npm run extract:pdf')
  process.exit(2)
}
const pages: { page: number; text: string; lines: string[] }[] = JSON.parse(
  readFileSync('build/pdf-pages.json', 'utf8')
)
const pageText = new Map(pages.map((p) => [p.page, p.lines.join(' ')]))

const conceptsParsed = conceptsFileSchema.parse(JSON.parse(readFileSync(join(DIR, 'concepts.json'), 'utf8')))
const conceptById = new Map(conceptsParsed.concepts.map((c) => [c.id, c]))
const groupIds = new Set(conceptsParsed.groups.map((g) => g.id))
for (const c of conceptsParsed.concepts) if (!groupIds.has(c.group)) err('concepts.json', c.id, `group không tồn tại: ${c.group}`)

type AnyCard = any
const files = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'concepts.json').sort()
const all: { file: string; card: AnyCard }[] = []
for (const file of files) {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(join(DIR, file), 'utf8'))
  } catch (e) {
    err(file, '(file)', `JSON không hợp lệ: ${(e as Error).message}`)
    continue
  }
  if (!Array.isArray(raw)) {
    err(file, '(file)', 'phải là mảng')
    continue
  }
  // Parse từng thẻ để báo đúng id
  raw.forEach((item: AnyCard, idx: number) => {
    const r = cardsFileSchema.safeParse([item])
    const id = item?.id ?? `#${idx}`
    if (!r.success) {
      for (const issue of r.error.issues) err(file, id, `schema: ${issue.path.slice(1).join('.')} ${issue.message}`)
      return
    }
    all.push({ file, card: r.data[0] })
  })
}

const typos = ['thích thích ứng', 'được tư do', 'được yêu cần', 'invesments']
const emoji = /\p{Extended_Pictographic}/u
const words = (s: string) => s.trim().split(/\s+/).length
const ids = new Map<string, string>()
const byId = new Map(all.map((x) => [x.card.id, x.card]))
const nextTargets = new Map<string, string>()

for (const { file, card } of all) {
  const id = card.id
  if (ids.has(id)) err(file, id, `id trùng với file ${ids.get(id)}`)
  ids.set(id, file)

  const concept = conceptById.get(card.conceptId)
  if (!concept) err(file, id, `conceptId không tồn tại: ${card.conceptId}`)
  else if (card.type === 'outside' && !concept.outside) err(file, id, 'outside phải thuộc khái niệm nhóm Ngoài sách')
  else if (card.type !== 'outside' && concept.outside) err(file, id, 'thẻ thuộc sách không được dùng khái niệm Ngoài sách')

  const strings = JSON.stringify(card)
  if (emoji.test(strings)) err(file, id, 'có emoji')
  const low = strings.toLowerCase()
  for (const t of typos) if (low.includes(t)) err(file, id, `chứa lỗi chính tả của bản dịch: "${t}"`)

  if (card.type === 'outside') {
    if ('source' in card) err(file, id, 'outside không được có source')
  } else {
    if (!card.source) err(file, id, 'thiếu source')
    else {
      const t = pageText.get(card.source.page)
      if (t === undefined) err(file, id, `trang ${card.source.page} không tồn tại`)
      else if (!quoteInText(t, card.source.quote)) err(file, id, `quote KHÔNG khớp text trang ${card.source.page}: "${card.source.quote}"`)
    }
  }

  if (card.type === 'concept' || card.type === 'didyouknow') {
    if (words(card.body) > 60) err(file, id, `body ${words(card.body)} từ (> 60)`)
    if (card.hook && !card.nextId) err(file, id, 'có hook nhưng thiếu nextId')
    if (card.nextId) {
      if (!card.hook) err(file, id, 'có nextId nhưng thiếu hook')
      const target = byId.get(card.nextId)
      if (!target) err(file, id, `nextId không tồn tại: ${card.nextId}`)
      else {
        if (target.type !== 'concept' && target.type !== 'didyouknow') err(file, id, 'nextId phải trỏ concept/didyouknow')
        if (nextTargets.has(card.nextId)) err(file, id, `nextId ${card.nextId} đã được ${nextTargets.get(card.nextId)} trỏ tới`)
        nextTargets.set(card.nextId, id)
        if (card.nextId === id) err(file, id, 'nextId trỏ chính nó')
      }
    }
  }
  if (card.type === 'quiz') {
    const correct = card.options.filter((o: any) => o.correct)
    if (correct.length !== 1) err(file, id, `quiz phải có đúng 1 đáp án đúng (có ${correct.length})`)
    for (const [i, o] of card.options.entries()) if (!o.correct && !o.why) err(file, id, `đáp án sai #${i + 1} thiếu why`)
    const texts = new Set(card.options.map((o: any) => o.text.trim().toLowerCase()))
    if (texts.size !== 4) err(file, id, 'đáp án trùng nhau')
  }
  if (card.type === 'scenario') {
    const best = card.options.filter((o: any) => o.best)
    if (best.length !== 1) err(file, id, `scenario phải có đúng 1 best (có ${best.length})`)
  }
}

const count = (pred: (c: AnyCard) => boolean) => all.filter((x) => pred(x.card)).length
const counts = {
  'concept+didyouknow': count((c) => c.type === 'concept' || c.type === 'didyouknow'),
  concept: count((c) => c.type === 'concept'),
  didyouknow: count((c) => c.type === 'didyouknow'),
  myth: count((c) => c.type === 'myth'),
  quiz: count((c) => c.type === 'quiz'),
  scenario: count((c) => c.type === 'scenario'),
  outside: count((c) => c.type === 'outside'),
  hooks: count((c) => !!c.nextId)
}
if (only.length === 0) {
  const min: [string, number][] = [
    ['concept+didyouknow', 120],
    ['myth', 30],
    ['quiz', 80],
    ['scenario', 100],
    ['outside', 60]
  ]
  for (const [k, n] of min) if ((counts as any)[k] < n) errors.push(`[số lượng] ${k}: ${(counts as any)[k]} < ${n}`)
  if (counts.hooks < 25) errors.push(`[số lượng] hook+nextId: ${counts.hooks} < 25 (mục tiêu ~30)`)
}

console.log('Số lượng:', JSON.stringify(counts))
if (errors.length) {
  console.error(`\n${errors.length} lỗi:`)
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log('✅ validate:content OK')

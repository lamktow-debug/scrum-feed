// Chuyển file Markdown thẻ sang JSON: npm run import:md -- <vào.md> <ra.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { parseMdCards } from '../src/shared/mdcards.ts'
import { cardsFileSchema } from '../src/shared/schema.ts'

const [inp, out] = process.argv.slice(2)
if (!inp || !out) {
  console.error('Dùng: npm run import:md -- <vào.md> <ra.json>')
  process.exit(2)
}
const { cards, errors } = parseMdCards(readFileSync(inp, 'utf8'))
const schema = cardsFileSchema.safeParse(cards)
if (!schema.success) for (const i of schema.error.issues) errors.push(`schema: thẻ #${Number(i.path[0]) + 1} ${i.path.slice(1).join('.')} ${i.message}`)
if (errors.length) {
  console.error(`${errors.length} lỗi:`)
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
writeFileSync(out, JSON.stringify(cards, null, 1) + '\n', 'utf8')
console.log(`Đã ghi ${cards.length} thẻ vào ${out}. Chạy tiếp: npm run validate:content`)

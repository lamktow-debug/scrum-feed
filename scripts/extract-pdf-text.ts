// Trích text từng trang PDF ra build/pdf-pages.json (nguồn sự thật cho validate quote).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const data = new Uint8Array(readFileSync('assets/scrum-guide.pdf'))
const doc = await getDocument({ data, useSystemFonts: true }).promise
const pages: { page: number; text: string; lines: string[] }[] = []
for (let p = 1; p <= doc.numPages; p++) {
  const page = await doc.getPage(p)
  const tc = await page.getTextContent()
  // Ghép theo dòng dựa trên hasEOL; nối trực tiếp các mảnh trong cùng dòng
  const lines: string[] = []
  let cur = ''
  for (const it of tc.items as any[]) {
    cur += it.str
    if (it.hasEOL) { lines.push(cur); cur = '' }
  }
  if (cur) lines.push(cur)
  pages.push({ page: p, text: (tc.items as any[]).map((i) => i.str + (i.hasEOL ? '\n' : '')).join(''), lines })
}
mkdirSync('build', { recursive: true })
writeFileSync('build/pdf-pages.json', JSON.stringify(pages, null, 1))
console.log(`Đã trích ${pages.length} trang -> build/pdf-pages.json`)

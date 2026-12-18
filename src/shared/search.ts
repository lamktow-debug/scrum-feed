// Tìm kiếm toàn cục (không phân biệt dấu/hoa thường). Hàm thuần.
import type { Card, Concept } from './types.ts'

export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
}

function titleOf(c: Card): string {
  return c.type === 'quiz' ? c.question : c.type === 'myth' ? c.myth : c.title
}

function bodyOf(c: Card): string {
  switch (c.type) {
    case 'concept':
    case 'didyouknow':
      return `${c.body} ${c.hook ?? ''} ${c.source.quote}`
    case 'outside':
      return `${c.body} ${c.example}`
    case 'myth':
      return `${c.truth} ${c.source.quote}`
    case 'quiz':
      return `${c.explanation} ${c.options.map((o) => o.text).join(' ')} ${c.source.quote}`
    case 'scenario':
      return `${c.situation} ${c.bookSays} ${c.options.map((o) => o.text).join(' ')} ${c.source.quote}`
  }
}

export interface SearchHit {
  kind: 'concept' | 'card'
  id: string
  title: string
  score: number
}

/** Mọi từ trong truy vấn phải xuất hiện; tiêu đề điểm cao hơn nội dung. */
export function search(cards: Card[], concepts: Concept[], query: string, limit = 30): SearchHit[] {
  const terms = fold(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const hits: SearchHit[] = []
  for (const c of concepts) {
    const t = fold(`${c.name} ${c.summary}`)
    if (terms.every((x) => t.includes(x))) hits.push({ kind: 'concept', id: c.id, title: c.name, score: fold(c.name).includes(terms.join(' ')) ? 100 : 60 })
  }
  for (const c of cards) {
    const title = fold(titleOf(c))
    const body = fold(bodyOf(c))
    if (!terms.every((x) => title.includes(x) || body.includes(x))) continue
    const inTitle = terms.every((x) => title.includes(x))
    hits.push({ kind: 'card', id: c.id, title: titleOf(c), score: (inTitle ? 50 : 10) + (title.includes(terms.join(' ')) ? 20 : 0) })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

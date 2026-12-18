// Nạp kho nội dung (JSON) và kiểm tra bằng zod lúc khởi động.
import { cardsFileSchema, conceptsFileSchema } from '@shared/schema'
import type { Card, Concept, Group } from '@shared/types'

const modules = import.meta.glob('@content/*.json', { eager: true, import: 'default' }) as Record<string, unknown>

let concepts: Concept[] = []
let groups: Group[] = []
const cards: Card[] = []

for (const [path, data] of Object.entries(modules)) {
  if (path.endsWith('/concepts.json')) {
    const f = conceptsFileSchema.parse(data)
    concepts = f.concepts as Concept[]
    groups = f.groups
  } else {
    cards.push(...(cardsFileSchema.parse(data) as Card[]))
  }
}

export const CONCEPTS: Concept[] = concepts
export const GROUPS: Group[] = groups
export const CARDS: Card[] = cards.sort((a, b) => (a.id < b.id ? -1 : 1))
export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]))
export const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]))
export const CONCEPT_ORDER = CONCEPTS.map((c) => c.id)

/** Quy ước: UI hiển thị số trang in = page - 1 */
export const printedPage = (page: number): number => page - 1

export const TYPE_LABEL: Record<Card['type'], string> = {
  concept: 'Khái niệm',
  didyouknow: 'Bạn có biết',
  myth: 'Hiểu lầm',
  quiz: 'Câu hỏi',
  scenario: 'Tình huống',
  outside: 'Ngoài sách'
}

/** Thẻ người dùng tự nhập: gộp vào kho lúc chạy (thay thế lần trước). Trả về số thẻ thêm vào. */
let userIds = new Set<string>()
export function setUserCards(list: Card[]): number {
  for (let i = CARDS.length - 1; i >= 0; i--) if (userIds.has(CARDS[i].id)) CARDS.splice(i, 1)
  userIds.forEach((id) => CARD_BY_ID.delete(id))
  userIds = new Set()
  for (const c of list) {
    if (CARD_BY_ID.has(c.id) || !CONCEPT_BY_ID.has(c.conceptId)) continue
    CARDS.push(c)
    CARD_BY_ID.set(c.id, c)
    userIds.add(c.id)
  }
  return userIds.size
}
export const isUserCard = (id: string): boolean => userIds.has(id)

import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { MEETINGS, pickMeetingCards } from '../src/shared/meeting.ts'
import { ASSESS_ITEMS, summarizeAssess } from '../src/shared/assess.ts'
import { fold, search } from '../src/shared/search.ts'
import { parseProgress } from '../src/shared/progress.ts'
import { emptyProgress, type Card, type Concept } from '../src/shared/types.ts'

const cards: Card[] = readdirSync('src/content')
  .filter((f) => f.endsWith('.json') && f !== 'concepts.json')
  .flatMap((f) => JSON.parse(readFileSync(`src/content/${f}`, 'utf8')) as Card[])
const concepts: Concept[] = JSON.parse(readFileSync('src/content/concepts.json', 'utf8')).concepts
const conceptIds = new Set(concepts.map((c) => c.id))
const seq = (): (() => number) => {
  let i = 0
  return () => ((i++ * 0.37) % 1)
}

describe('chuẩn bị họp', () => {
  it('mọi cuộc họp trỏ tới khái niệm có thật và có thẻ', () => {
    for (const m of MEETINGS) {
      for (const id of m.conceptIds) expect(conceptIds.has(id), `${m.id}:${id}`).toBe(true)
      expect(pickMeetingCards(cards, m, {}, seq()).length).toBeGreaterThanOrEqual(5)
    }
  })
  it('chọn tối đa 7 thẻ, không trùng, không có thẻ ngoài sách, đúng khái niệm', () => {
    for (const m of MEETINGS) {
      const r = pickMeetingCards(cards, m, {}, seq())
      expect(r.length).toBeLessThanOrEqual(7)
      expect(new Set(r.map((c) => c.id)).size).toBe(r.length)
      for (const c of r) {
        expect(c.type).not.toBe('outside')
        expect(m.conceptIds).toContain(c.conceptId)
      }
    }
  })
})

describe('tự đánh giá', () => {
  it('mọi mục trỏ tới khái niệm có thật, id duy nhất', () => {
    expect(new Set(ASSESS_ITEMS.map((i) => i.id)).size).toBe(ASSESS_ITEMS.length)
    for (const i of ASSESS_ITEMS) expect(conceptIds.has(i.conceptId)).toBe(true)
  })
  it('tính điểm và xếp chỗ lệch: chưa đúng trước', () => {
    const s = summarizeAssess({ [ASSESS_ITEMS[0].id]: 2, [ASSESS_ITEMS[1].id]: 0, [ASSESS_ITEMS[2].id]: 1 })
    expect(s.answered).toBe(3)
    expect(s.score).toBeCloseTo(3 / 6)
    expect(s.gaps.map((g) => g.rating)).toEqual([0, 1])
    expect(summarizeAssess({}).score).toBe(0)
  })
})

describe('tìm kiếm', () => {
  it('bỏ dấu và hoa thường', () => {
    expect(fold('Huỷ Sprint Đầu')).toBe('huy sprint dau')
  })
  it('tìm "huy sprint" ra khái niệm huỷ Sprint, không dấu cũng được', () => {
    const h = search(cards, concepts, 'huy sprint')
    expect(h.some((x) => x.kind === 'concept' && x.id === 'cancel-sprint')).toBe(true)
    expect(h.length).toBeGreaterThan(1)
  })
  it('truy vấn rỗng hoặc vô nghĩa không ra kết quả', () => {
    expect(search(cards, concepts, '   ')).toEqual([])
    expect(search(cards, concepts, 'zzzzqqq')).toEqual([])
  })
})

describe('progress: ghi chú, đánh giá, sao lưu giữ nguyên khi đọc', () => {
  it('giữ notes, assess và cài đặt sao lưu', () => {
    const p = emptyProgress(1)
    p.notes = { 'c-x-001': 'hỏi anh Nam' }
    p.assess = { ratings: { 'a-pb': 1 }, updatedAt: 5 }
    p.settings.backupDir = '/tmp/x'
    p.settings.backupEnabled = true
    const r = parseProgress(JSON.parse(JSON.stringify(p)))!
    expect(r.notes).toEqual(p.notes)
    expect(r.assess).toEqual(p.assess)
    expect(r.settings.backupDir).toBe('/tmp/x')
    expect(parseProgress({ schemaVersion: 1 })!.settings.backupEnabled).toBe(false)
  })
})

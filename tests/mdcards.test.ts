import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseMdCards } from '../src/shared/mdcards.ts'
import { cardsFileSchema } from '../src/shared/schema.ts'

describe('Markdown -> thẻ', () => {
  it('mẫu trong docs chuyển đúng 4 loại và qua schema', () => {
    const r = parseMdCards(readFileSync('docs/templates/cards.example.md', 'utf8'))
    expect(r.errors).toEqual([])
    expect(r.cards.map((c) => c.type)).toEqual(['concept', 'myth', 'quiz', 'outside'])
    expect(cardsFileSchema.safeParse(r.cards).success).toBe(true)
    const quiz = r.cards[2] as { options: { correct: boolean; why?: string }[] }
    expect(quiz.options.filter((o) => o.correct)).toHaveLength(1)
    expect(quiz.options.filter((o) => !o.correct).every((o) => !!o.why)).toBe(true)
  })
  it('tự sinh id duy nhất khi không ghi Id', () => {
    const md = 'Loại: outside\nKhái niệm: kanban\nTiêu đề: A\nNội dung: b\nVí dụ: c\n---\nLoại: outside\nKhái niệm: kanban\nTiêu đề: D\nNội dung: e\nVí dụ: f\n'
    const ids = parseMdCards(md).cards.map((c) => c.id)
    expect(ids).toEqual(['o-kanban-900', 'o-kanban-901'])
  })
  it('báo lỗi rõ khi thiếu trường hoặc quiz sai quy tắc', () => {
    const md = 'Loại: quiz\nKhái niệm: sprint\nCâu hỏi: ?\n+ a\n- b\nGiải thích: x\nTrang: 8\nTrích: yyyyyyyyyyyyyyyy\n'
    const e = parseMdCards(md).errors.join('\n')
    expect(e).toContain('đúng 4 đáp án')
    expect(e).toContain('thiếu lý do')
    expect(parseMdCards('Khái niệm: sprint\nTiêu đề: a').errors.join()).toContain('Loại')
  })
  it('dòng thụt vào nối vào giá trị trước', () => {
    const md = 'Loại: outside\nKhái niệm: kanban\nTiêu đề: A\nNội dung: một\n  hai\nVí dụ: c\n'
    expect((parseMdCards(md).cards[0] as { body: string }).body).toBe('một hai')
  })
})

import { describe, it, expect } from 'vitest'
import { buildExam, gradeExam, shouldRemindExam, isQuestion } from '../src/shared/exam.ts'
import type { Card, QuestionCard } from '../src/shared/types.ts'
import type { Mastery } from '../src/shared/mastery.ts'

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const src = { page: 2, quote: 'q' }
const quiz = (id: string, c: string): Card => ({ id, conceptId: c, difficulty: 1, type: 'quiz', question: 'q', options: [], explanation: '', source: src })
const scen = (id: string, c: string): Card => ({ id, conceptId: c, difficulty: 1, type: 'scenario', title: 't', situation: '', options: [], bookSays: '', source: src })
const other = (id: string, c: string): Card => ({ id, conceptId: c, difficulty: 1, type: 'outside', title: 't', body: '', example: '' })

const concepts = Array.from({ length: 10 }, (_, i) => `c${i}`)
const cards: Card[] = []
for (const c of concepts) {
  for (let i = 0; i < 5; i++) cards.push(i % 2 ? quiz(`${c}-q${i}`, c) : scen(`${c}-s${i}`, c))
  cards.push(other(`${c}-o`, c))
}
const m = (conceptId: string, score: number): Mastery => ({ conceptId, score, attempts: 5, accuracy: score, matureRatio: 0, level: 1 })

describe('exam', () => {
  it.each([20, 30])('đúng size %i, chỉ quiz/scenario, không trùng', (size) => {
    for (let seed = 1; seed <= 10; seed++) {
      const e = buildExam(size, cards, {}, mulberry(seed))
      expect(e).toHaveLength(size)
      expect(e.every(isQuestion)).toBe(true)
      expect(new Set(e.map((c) => c.id)).size).toBe(size)
    }
  })
  it('phủ nhiều khái niệm', () => {
    const e = buildExam(20, cards, {}, mulberry(3))
    expect(new Set(e.map((c) => c.conceptId)).size).toBeGreaterThanOrEqual(8)
  })
  it('ít câu hơn size thì trả hết', () => {
    expect(buildExam(20, cards.slice(0, 4), {}, mulberry(1)).length).toBeLessThanOrEqual(4)
  })
  it('ưu tiên khái niệm yếu', () => {
    const mastery = { c0: m('c0', 0.1), c1: m('c1', 0.1) }
    let weakCount = 0, normalAvg = 0
    for (let seed = 1; seed <= 20; seed++) {
      const e = buildExam(12, cards, mastery, mulberry(seed))
      const w = e.filter((x) => x.conceptId === 'c0' || x.conceptId === 'c1').length
      weakCount += w
      normalAvg += (e.length - w) / 8
    }
    expect(weakCount / 20 / 2).toBeGreaterThan(normalAvg / 20)
  })
  it('gradeExam: điểm, perConcept, weak', () => {
    const q = (id: string, c: string) => quiz(id, c) as QuestionCard
    const r = gradeExam(
      [
        { card: q('1', 'a'), correct: true },
        { card: q('2', 'a'), correct: true },
        { card: q('3', 'b'), correct: false },
        { card: q('4', 'b'), correct: true },
        { card: q('5', 'c'), correct: false }
      ],
      123
    )
    expect(r.t).toBe(123)
    expect(r.total).toBe(5)
    expect(r.correct).toBe(3)
    expect(r.perConcept).toEqual({ a: { correct: 2, total: 2 }, b: { correct: 1, total: 2 }, c: { correct: 0, total: 1 } })
    expect(r.weak.sort()).toEqual(['b', 'c'])
  })
  it('shouldRemindExam: 7 ngày hoặc 150 thẻ', () => {
    const now = 100 * 86_400_000
    const day = 86_400_000
    expect(shouldRemindExam({ createdAt: now - 6 * day, lastExamAt: null, seenSinceExam: 149 }, now)).toBe(false)
    expect(shouldRemindExam({ createdAt: now - 7 * day, lastExamAt: null, seenSinceExam: 0 }, now)).toBe(true)
    expect(shouldRemindExam({ createdAt: 0, lastExamAt: now - day, seenSinceExam: 0 }, now)).toBe(false)
    expect(shouldRemindExam({ createdAt: 0, lastExamAt: now - day, seenSinceExam: 150 }, now)).toBe(true)
  })
})

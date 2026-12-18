import { describe, it, expect } from 'vitest'
import { conceptMastery, levelOf, isWeak, allMastery } from '../src/shared/mastery.ts'
import type { AnswerLog, Card, SrsState } from '../src/shared/types.ts'
import { newState } from '../src/shared/srs.ts'

const card = (id: string, conceptId = 'c1'): Card => ({ id, conceptId, difficulty: 1, type: 'outside', title: id, body: '', example: '' })
const ans = (i: number, grade: AnswerLog['grade'], conceptId = 'c1'): AnswerLog => ({ t: i, cardId: 'x', conceptId, grade })
const srsWith = (m: Record<string, number>): Record<string, SrsState> =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { ...newState('2026-01-01'), interval: v }]))

describe('mastery', () => {
  it('chưa có trả lời: score 0, level 0, không yếu', () => {
    const m = conceptMastery('c1', [card('a')], [], {})
    expect(m.score).toBe(0)
    expect(m.level).toBe(0)
    expect(isWeak(m)).toBe(false)
    expect(isWeak(undefined)).toBe(false)
  })
  it('trọng số 0.6 accuracy + 0.4 mature', () => {
    const cards = [card('a'), card('b')]
    const answers = [ans(1, 'good'), ans(2, 'again')]
    const m = conceptMastery('c1', cards, answers, srsWith({ a: 7, b: 6 }))
    expect(m.accuracy).toBeCloseTo(0.5)
    expect(m.matureRatio).toBeCloseTo(0.5)
    expect(m.score).toBeCloseTo(0.6 * 0.5 + 0.4 * 0.5)
  })
  it('chỉ tính 10 lần gần nhất, và bỏ qua khái niệm khác', () => {
    const answers: AnswerLog[] = []
    for (let i = 0; i < 5; i++) answers.push(ans(i, 'again'))
    for (let i = 5; i < 15; i++) answers.push(ans(i, 'good'))
    answers.push(ans(99, 'again', 'other'))
    const m = conceptMastery('c1', [card('a')], answers, {})
    expect(m.accuracy).toBe(1)
    expect(m.attempts).toBe(15)
  })
  it('interval >= 7 mới là mature', () => {
    const m = conceptMastery('c1', [card('a'), card('b')], [ans(1, 'good')], srsWith({ a: 7, b: 6 }))
    expect(m.matureRatio).toBe(0.5)
  })
  it('levelOf ngưỡng 0.4 / 0.75', () => {
    expect(levelOf(0, 0)).toBe(0)
    expect(levelOf(0.39, 1)).toBe(1)
    expect(levelOf(0.4, 1)).toBe(2)
    expect(levelOf(0.74, 1)).toBe(2)
    expect(levelOf(0.75, 1)).toBe(3)
  })
  it('isWeak khi score < 0.6 và có trả lời', () => {
    const weak = conceptMastery('c1', [card('a')], [ans(1, 'again'), ans(2, 'good')], {})
    expect(weak.score).toBeCloseTo(0.3)
    expect(isWeak(weak)).toBe(true)
    const strong = conceptMastery('c1', [card('a')], [ans(1, 'good')], srsWith({ a: 10 }))
    expect(strong.score).toBeCloseTo(1)
    expect(isWeak(strong)).toBe(false)
    expect(strong.level).toBe(3)
  })
  it('allMastery trả về mọi khái niệm', () => {
    const r = allMastery(
      [{ id: 'c1', name: '', group: 'g', pages: [], summary: '' }, { id: 'c2', name: '', group: 'g', pages: [], summary: '' }],
      [card('a', 'c1'), card('b', 'c2')],
      [ans(1, 'good', 'c1')],
      {}
    )
    expect(Object.keys(r)).toEqual(['c1', 'c2'])
    expect(r.c2.level).toBe(0)
  })
})

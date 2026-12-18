import { describe, it, expect } from 'vitest'
import { buildSession, pickUnits, requeueIndex, interleave, type BuildOpts } from '../src/shared/scheduler.ts'
import { newState, addDays } from '../src/shared/srs.ts'
import { emptyProgress, type Card, type Progress } from '../src/shared/types.ts'
import type { Mastery } from '../src/shared/mastery.ts'

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const TODAY = '2026-03-10'
const src = { page: 2, quote: 'q' }
const NC = 20
const conceptOrder = Array.from({ length: NC }, (_, i) => `c${i}`)

function mk(type: Card['type'], id: string, conceptId: string, extra: object = {}): Card {
  const base = { id, conceptId, difficulty: 1 as const }
  switch (type) {
    case 'concept': return { ...base, type, title: id, body: '', source: src, ...extra }
    case 'didyouknow': return { ...base, type, title: id, body: '', source: src, ...extra }
    case 'myth': return { ...base, type, myth: '', truth: '', source: src }
    case 'quiz': return { ...base, type, question: '', options: [], explanation: '', source: src }
    case 'scenario': return { ...base, type, title: id, situation: '', options: [], bookSays: '', source: src }
    default: return { ...base, type: 'outside', title: id, body: '', example: '' }
  }
}

// 20 khái niệm x 4 thẻ = 80 thẻ nhiều loại; mỗi khái niệm có 1 cặp hook -> đáp án
function deck(): Card[] {
  const cards: Card[] = []
  const extras: Card['type'][] = ['myth', 'scenario', 'didyouknow', 'outside', 'quiz']
  for (let c = 0; c < NC; c++) {
    const cid = `c${c}`
    const hookType = c % 2 ? 'didyouknow' : 'concept'
    cards.push(mk(hookType, `${cid}-hook`, cid, { hook: 'vì sao?', nextId: `${cid}-ans` }))
    cards.push(mk(c % 3 === 0 ? 'myth' : 'quiz', `${cid}-ans`, cid))
    cards.push(mk(extras[c % 5], `${cid}-x`, cid))
    cards.push(mk(extras[(c + 2) % 5], `${cid}-y`, cid))
  }
  return cards
}
const cards = deck()
const byId = new Map(cards.map((c) => [c.id, c]))

function opts(over: Partial<BuildOpts> = {}, progress: Progress = emptyProgress(1)): BuildOpts {
  return { size: 40, cards, progress, mastery: {}, conceptOrder, today: TODAY, rng: mulberry(1), ...over }
}
const weakM = (id: string): Mastery => ({ conceptId: id, score: 0.1, attempts: 5, accuracy: 0.1, matureRatio: 0, level: 1 })

function checkInterleave(s: Card[]) {
  for (let i = 2; i < s.length; i++) {
    expect(!(s[i].type === s[i - 1].type && s[i].type === s[i - 2].type), `3 cùng loại tại ${i}`).toBe(true)
  }
  for (let i = 1; i < s.length; i++) {
    if (s[i].conceptId === s[i - 1].conceptId) {
      const p = s[i - 1] as { nextId?: string }
      expect(p.nextId, `2 cùng khái niệm tại ${i}: ${s[i - 1].id} -> ${s[i].id}`).toBe(s[i].id)
    }
  }
}

describe('scheduler', () => {
  it('không có 3 cùng loại / 2 cùng khái niệm liên tiếp (nhiều seed, 2 cỡ phiên)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const size of [12, 40]) {
        const s = buildSession(opts({ size, rng: mulberry(seed) }))
        expect(s.length).toBeGreaterThanOrEqual(size)
        checkInterleave(s)
        expect(new Set(s.map((c) => c.id)).size).toBe(s.length)
      }
    }
  })

  it('cặp hook -> nextId xếp liền nhau', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = buildSession(opts({ rng: mulberry(seed) }))
      s.forEach((c, i) => {
        const nid = (c as { nextId?: string }).nextId
        if (nid && s.some((x) => x.id === nid)) expect(s[i + 1]?.id).toBe(nid)
      })
    }
  })

  it('thẻ đến hạn <= 40% phiên và đứng đầu ưu tiên', () => {
    const p = emptyProgress(1)
    // 30 thẻ quá hạn (không phải thẻ đích/hook)
    const dueCards = cards.filter((c) => c.id.endsWith('-x') || c.id.endsWith('-y')).slice(0, 30)
    dueCards.forEach((c, i) => (p.srs[c.id] = { ...newState(TODAY), due: addDays(TODAY, -(i + 1)), interval: 3, reps: 2 }))
    const dueIds = new Set(dueCards.map((c) => c.id))
    const o = opts({ size: 40 }, p)
    const units = pickUnits(o)
    const flat = units.flat()
    const firstN = flat.slice(0, 16)
    expect(firstN.every((c) => dueIds.has(c.id))).toBe(true)
    // quá hạn lâu nhất trước
    expect(flat[0].id).toBe(dueCards[29].id)
    const s = buildSession(o)
    expect(s.filter((c) => dueIds.has(c.id)).length).toBeLessThanOrEqual(16)
    checkInterleave(s)
  })

  it('thẻ mới theo thứ tự khái niệm', () => {
    const flat = pickUnits(opts({ size: 12 })).flat()
    const idx = flat.map((c) => conceptOrder.indexOf(c.conceptId))
    for (let i = 1; i < idx.length; i++) expect(idx[i]).toBeGreaterThanOrEqual(idx[i - 1])
    expect(flat[0].conceptId).toBe('c0')
  })

  it('khái niệm yếu được chèn thêm (~20%)', () => {
    const mastery = { c8: weakM('c8'), c9: weakM('c9') }
    let withWeak = 0, without = 0
    for (let seed = 1; seed <= 20; seed++) {
      withWeak += buildSession(opts({ size: 12, mastery, rng: mulberry(seed) })).filter((c) => c.conceptId === 'c8' || c.conceptId === 'c9').length
      without += buildSession(opts({ size: 12, rng: mulberry(seed) })).filter((c) => c.conceptId === 'c8' || c.conceptId === 'c9').length
    }
    expect(withWeak).toBeGreaterThan(without)
    expect(withWeak / 20).toBeGreaterThanOrEqual(2)
  })

  it('onlyDue chỉ trả thẻ đến hạn', () => {
    const p = emptyProgress(1)
    p.srs['c1-x'] = { ...newState(TODAY), due: TODAY }
    p.srs['c2-x'] = { ...newState(TODAY), due: '2026-03-09' }
    p.srs['c3-x'] = { ...newState(TODAY), due: '2026-03-11' }
    const s = buildSession(opts({ onlyDue: true }, p))
    expect(s.map((c) => c.id).sort()).toEqual(['c1-x', 'c2-x'])
    expect(buildSession(opts({ onlyDue: true }))).toEqual([])
  })

  it('onlyConcept chỉ lấy thẻ của khái niệm đó', () => {
    const s = buildSession(opts({ onlyConcept: 'c4', size: 12 }))
    expect(s.length).toBeGreaterThan(0)
    expect(s.every((c) => c.conceptId === 'c4')).toBe(true)
    expect(s.length).toBeLessThanOrEqual(8)
  })

  it('exclude loại thẻ đã hiện', () => {
    const first = buildSession(opts({ size: 12 }))
    const ex = new Set(first.map((c) => c.id))
    const next = buildSession(opts({ size: 12, exclude: ex }))
    expect(next.length).toBeGreaterThan(0)
    expect(next.some((c) => ex.has(c.id))).toBe(false)
  })

  it('interleave tách thẻ cùng loại', () => {
    const units = ['a', 'b', 'c', 'd'].map((x, i) => [mk('quiz', x, `c${i}`)])
    units.push([mk('myth', 'm', 'c5')])
    const out = interleave(units)
    expect(out).toHaveLength(5)
    checkInterleave(out)
  })

  it('requeueIndex cách 3-5 thẻ sau thẻ hiện tại', () => {
    for (const r of [0, 0.34, 0.5, 0.67, 0.99]) {
      const i = requeueIndex(10, 100, () => r)
      expect(i).toBeGreaterThanOrEqual(14)
      expect(i).toBeLessThanOrEqual(16)
    }
    expect(requeueIndex(10, 100, () => 0)).toBe(14)
    expect(requeueIndex(10, 100, () => 0.99)).toBe(16)
    expect(requeueIndex(98, 100, () => 0.5)).toBe(100)
  })
})
void byId

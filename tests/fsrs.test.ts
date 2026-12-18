import { describe, it, expect } from 'vitest'
import { DESIRED_RETENTION, W, initDifficulty, initStability, intervalFor, nextDifficulty, nextStability, retrievability } from '../src/shared/fsrs.ts'
import { addDays, review } from '../src/shared/srs.ts'

describe('FSRS', () => {
  it('xác suất nhớ bằng 90% đúng lúc t = S, và 100% lúc t = 0', () => {
    expect(retrievability(0, 5)).toBeCloseTo(1)
    expect(retrievability(5, 5)).toBeCloseTo(DESIRED_RETENTION, 2)
  })
  it('khoảng ôn với độ giữ 90% xấp xỉ độ ổn định', () => {
    expect(intervalFor(10)).toBe(10)
    expect(intervalFor(0.3)).toBe(1)
  })
  it('lần đầu: Again < Good < Easy về độ ổn định, độ khó trong 1..10', () => {
    expect(initStability('again')).toBeLessThan(initStability('good'))
    expect(initStability('good')).toBeLessThan(initStability('easy'))
    expect(initStability('good')).toBeCloseTo(W[2])
    for (const g of ['again', 'good', 'easy'] as const) {
      const d = initDifficulty(g)
      expect(d).toBeGreaterThanOrEqual(1)
      expect(d).toBeLessThanOrEqual(10)
    }
    expect(initDifficulty('again')).toBeGreaterThan(initDifficulty('easy'))
  })
  it('ôn đúng hạn: Good tăng độ ổn định, Easy tăng hơn, Again giảm xuống thấp hơn', () => {
    const s = 10, d = 5, r = 0.9
    const good = nextStability(d, s, r, 'good')
    expect(good).toBeGreaterThan(s)
    expect(nextStability(d, s, r, 'easy')).toBeGreaterThan(good)
    expect(nextStability(d, s, r, 'again')).toBeLessThan(s)
    expect(nextDifficulty(5, 'again')).toBeGreaterThan(5)
    expect(nextDifficulty(5, 'easy')).toBeLessThan(5)
  })
})

describe('review với thuật toán FSRS', () => {
  const today = '2026-03-01'
  it('thẻ mới: Good ra vài ngày, Easy ra lâu hơn, Again ra 1 ngày', () => {
    const good = review(undefined, 'good', today, 'fsrs')
    const easy = review(undefined, 'easy', today, 'fsrs')
    const again = review(undefined, 'again', today, 'fsrs')
    expect(good.interval).toBe(4)
    expect(easy.interval).toBeGreaterThan(good.interval)
    expect(again.interval).toBe(1)
    expect(again.lapses).toBe(1)
    expect(good.due).toBe(addDays(today, good.interval))
  })
  it('ôn đúng hạn nhiều lần thì khoảng cách tăng dần; sai thì quay về ngắn', () => {
    let st = review(undefined, 'good', today, 'fsrs')
    let day = today
    const intervals = [st.interval]
    for (let i = 0; i < 4; i++) {
      day = st.due
      st = review(st, 'good', day, 'fsrs')
      intervals.push(st.interval)
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]).toBeGreaterThan(intervals[i - 1])
    const lapsed = review(st, 'again', st.due, 'fsrs')
    expect(lapsed.interval).toBe(1)
    expect(lapsed.stability!).toBeLessThan(st.stability!)
    expect(lapsed.reps).toBe(0)
  })
  it('đổi từ SM-2 sang FSRS không mất tiến độ: khởi tạo từ khoảng cách cũ', () => {
    let sm = review(undefined, 'good', today, 'sm2')
    sm = review(sm, 'good', sm.due, 'sm2')
    sm = review(sm, 'good', sm.due, 'sm2')
    expect(sm.interval).toBeGreaterThanOrEqual(7)
    const f = review(sm, 'good', sm.due, 'fsrs')
    expect(f.interval).toBeGreaterThan(sm.interval - 1)
    expect(f.lapses).toBe(sm.lapses)
    expect(f.stability).toBeGreaterThan(0)
  })
  it('SM-2 vẫn như cũ (mặc định khi không truyền thuật toán)', () => {
    expect(review(undefined, 'good', today).interval).toBe(1)
    expect(review(review(undefined, 'good', today), 'good', '2026-03-02').interval).toBe(3)
  })
})

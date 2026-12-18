import { describe, it, expect } from 'vitest'
import { review, newState, addDays, dateStr, isDue, canEasy } from '../src/shared/srs.ts'

const T = '2026-03-10'

describe('srs', () => {
  it('again: reps=0, interval=1, ease-0.2, lapses+1', () => {
    const s = review(newState(T), 'again', T)
    expect(s.reps).toBe(0)
    expect(s.interval).toBe(1)
    expect(s.ease).toBeCloseTo(2.3)
    expect(s.lapses).toBe(1)
    expect(s.due).toBe('2026-03-11')
    expect(s.goodStreak).toBe(0)
  })
  it('again nhiều lần: ease không dưới 1.3', () => {
    let s = newState(T)
    for (let i = 0; i < 20; i++) s = review(s, 'again', T)
    expect(s.ease).toBe(1.3)
    expect(s.lapses).toBe(20)
  })
  it('good: 1 -> 3 -> interval*ease', () => {
    const s1 = review(undefined, 'good', T)
    expect(s1.interval).toBe(1)
    const s2 = review(s1, 'good', T)
    expect(s2.interval).toBe(3)
    const s3 = review(s2, 'good', T)
    expect(s3.interval).toBe(Math.round(3 * 2.5))
    expect(s3.due).toBe(addDays(T, s3.interval))
    expect(s3.goodStreak).toBe(3)
  })
  it('again sau good đặt lại chuỗi', () => {
    let s = review(review(undefined, 'good', T), 'good', T)
    s = review(s, 'again', T)
    expect(s.goodStreak).toBe(0)
    expect(s.reps).toBe(0)
  })
  it('easy dài hơn good', () => {
    let g = newState(T)
    let e = newState(T)
    for (let i = 0; i < 4; i++) {
      g = review(g, 'good', T)
      e = review(e, 'easy', T)
      expect(e.interval).toBeGreaterThan(g.interval)
    }
  })
  it('addDays qua mốc tháng/năm/nhuận', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2026-01-01', 365)).toBe('2027-01-01')
  })
  it('dateStr theo ngày địa phương', () => {
    expect(dateStr(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(dateStr(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })
  it('isDue so theo chuỗi ngày', () => {
    const s = { ...newState(T), due: '2026-03-10' }
    expect(isDue(s, '2026-03-10')).toBe(true)
    expect(isDue(s, '2026-03-11')).toBe(true)
    expect(isDue(s, '2026-03-09')).toBe(false)
    expect(isDue(undefined, T)).toBe(false)
  })
  it('canEasy sau 2 lần đúng liên tiếp', () => {
    expect(canEasy(undefined)).toBe(false)
    const s1 = review(undefined, 'good', T)
    expect(canEasy(s1)).toBe(false)
    const s2 = review(s1, 'good', T)
    expect(canEasy(s2)).toBe(true)
    expect(canEasy(review(s2, 'again', T))).toBe(false)
  })
})

import { describe, it, expect } from 'vitest'
import { parseProgress } from '../src/shared/progress.ts'
import { DEFAULT_SETTINGS } from '../src/shared/types.ts'

describe('parseProgress', () => {
  it('từ chối schemaVersion sai / không phải object', () => {
    expect(parseProgress({ schemaVersion: 2 })).toBeNull()
    expect(parseProgress({})).toBeNull()
    expect(parseProgress(null)).toBeNull()
    expect(parseProgress([])).toBeNull()
    expect(parseProgress('x')).toBeNull()
  })
  it('điền mặc định', () => {
    const p = parseProgress({ schemaVersion: 1 }, 555)!
    expect(p.createdAt).toBe(555)
    expect(p.srs).toEqual({})
    expect(p.saved).toEqual([])
    expect(p.answers).toEqual([])
    expect(p.exams).toEqual([])
    expect(p.viewed).toEqual({})
    expect(p.daily).toEqual({})
    expect(p.seenSinceExam).toBe(0)
    expect(p.lastExamAt).toBeNull()
    expect(p.settings).toEqual(DEFAULT_SETTINGS)
  })
  it('giữ dữ liệu hợp lệ, merge settings, lọc saved sai kiểu', () => {
    const p = parseProgress({
      schemaVersion: 1, createdAt: 9, saved: ['a', 3, 'b'], seenSinceExam: 4, lastExamAt: 7,
      settings: { pdfZoom: 2 }, viewed: { a: 2 }
    })!
    expect(p.createdAt).toBe(9)
    expect(p.saved).toEqual(['a', 'b'])
    expect(p.seenSinceExam).toBe(4)
    expect(p.lastExamAt).toBe(7)
    expect(p.settings.pdfZoom).toBe(2)
    expect(p.settings.notifyTimes).toEqual(DEFAULT_SETTINGS.notifyTimes)
    expect(p.viewed).toEqual({ a: 2 })
  })
  it('trường sai kiểu rơi về mặc định', () => {
    const p = parseProgress({ schemaVersion: 1, srs: [], answers: 'x', createdAt: 'z', lastExamAt: 'n' }, 1)!
    expect(p.srs).toEqual({})
    expect(p.answers).toEqual([])
    expect(p.createdAt).toBe(1)
    expect(p.lastExamAt).toBeNull()
  })
})

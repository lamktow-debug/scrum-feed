import { describe, expect, it } from 'vitest'
import { addDays, burndown, lessonStatus, mondayOf, moveToBacklog, moveToSprint, newPlan, reorderBacklog, startNextSprint } from '../src/shared/plan.ts'
import type { Card } from '../src/shared/types.ts'

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
describe('plan', () => {
  it('monday and addDays', () => {
    expect(mondayOf('2026-12-17')).toBe('2026-12-14')
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })
  it('new plan takes first five, rest in backlog', () => {
    const p = newPlan(ids, '2026-12-17')
    expect(p.sprints[0].items).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(p.backlog).toEqual(['f', 'g'])
    expect(p.sprints[0].end).toBe('2026-12-20')
  })
  it('next sprint starts after previous and drains backlog', () => {
    const p = startNextSprint(newPlan(ids, '2026-12-17'))
    expect(p.sprints).toHaveLength(2)
    expect(p.sprints[1].start).toBe('2026-12-21')
    expect(p.sprints[1].items).toEqual(['f', 'g'])
    expect(p.backlog).toEqual([])
  })
  it('move between sprint and backlog, reorder', () => {
    let p = newPlan(ids, '2026-12-17')
    p = moveToSprint(p, 'f')
    expect(p.sprints[0].items).toContain('f')
    expect(p.backlog).toEqual(['g'])
    p = moveToBacklog(p, 'a', 0)
    expect(p.backlog).toEqual(['a', 'g'])
    p = reorderBacklog(p, 'g', 0)
    expect(p.backlog).toEqual(['g', 'a'])
  })
  it('lesson status derives from progress, override wins', () => {
    expect(lessonStatus({ viewed: 0, due: 0, level: 0 })).toBe('todo')
    expect(lessonStatus({ viewed: 2, due: 0, level: 1 })).toBe('doing')
    expect(lessonStatus({ viewed: 2, due: 1, level: 2 })).toBe('review')
    expect(lessonStatus({ viewed: 9, due: 0, level: 3 })).toBe('done')
    expect(lessonStatus({ viewed: 0, due: 0, level: 0 }, 'done')).toBe('done')
  })
  it('burndown counts first good answers per day', () => {
    const p = newPlan(['a'], '2026-12-17')
    const cards = [{ id: 'c1' }, { id: 'c2' }] as unknown as Card[]
    const t = (d: string) => new Date(`${d}T12:00:00`).getTime()
    const b = burndown(p.sprints[0], () => cards, [{ t: t('2026-12-15'), cardId: 'c1', conceptId: 'a', grade: 'good' }], '2026-12-16')
    expect(b.total).toBe(2)
    expect(b.remaining[0]).toBe(2)
    expect(b.remaining[1]).toBe(1)
    expect(b.remaining[3]).toBeNull()
  })
})

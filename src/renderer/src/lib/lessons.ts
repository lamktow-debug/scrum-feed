import { newPlan, lessonStatus, STATUS_LABEL } from '@shared/plan'
import type { LessonStatus, Plan, Progress } from '@shared/types'
import { isDue } from '@shared/srs'
import { CARDS, CONCEPTS, CONCEPT_BY_ID, CONCEPT_ORDER } from '../content'
import { masteryOf, todayStr } from '../store'
import { chapterOf } from './chapter'

export const cardsOf = (conceptId: string) => CARDS.filter((c) => c.conceptId === conceptId)
export const planOf = (p: Progress): Plan => p.plan ?? newPlan(CONCEPT_ORDER, todayStr())

export interface Lesson {
  id: string
  key: string
  name: string
  status: LessonStatus
  pct: number
  cards: number
  due: number
  mins: number
  color: string
  chapter: string
}

export function lessonsOf(p: Progress, ids: string[]): Lesson[] {
  const m = masteryOf(p)
  const plan = planOf(p)
  const today = todayStr()
  return ids.map((id) => {
    const cards = cardsOf(id)
    const viewed = cards.filter((c) => (p.viewed[c.id] ?? 0) > 0).length
    const due = cards.filter((c) => p.srs[c.id] && isDue(p.srs[c.id], today)).length
    const mm = m[id]
    const idx = CONCEPT_ORDER.indexOf(id)
    const ch = chapterOf(id)
    return {
      id,
      key: `SCR-${String(idx + 1).padStart(2, '0')}`,
      name: CONCEPT_BY_ID.get(id)?.name ?? id,
      status: lessonStatus({ viewed, due, level: mm?.level ?? 0 }, plan.status[id]),
      pct: Math.round((mm?.score ?? 0) * 100),
      cards: cards.length,
      due,
      mins: Math.max(1, Math.round(cards.length * 0.75)),
      color: ch.color,
      chapter: ch.name
    }
  })
}
export { STATUS_LABEL, CONCEPTS }

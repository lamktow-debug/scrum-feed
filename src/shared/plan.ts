// Lộ trình học kiểu dự án: Sprint học, Backlog, trạng thái bài học. Hàm thuần.
import type { AnswerLog, Card, LessonStatus, Plan, Sprint } from './types.ts'
import { dateStr } from './srs.ts'

export const SPRINT_DAYS = 7
export const SPRINT_SIZE = 5
export const STATUS_ORDER: LessonStatus[] = ['todo', 'doing', 'review', 'done']
export const STATUS_LABEL: Record<LessonStatus, string> = { todo: 'Cần học', doing: 'Đang học', review: 'Cần ôn', done: 'Đã nhớ' }

const DAY = 86400000
const parse = (iso: string): Date => new Date(`${iso}T00:00:00`)
export const addDays = (iso: string, n: number): string => dateStr(new Date(parse(iso).getTime() + n * DAY))
export const daysBetween = (a: string, b: string): number => Math.round((parse(b).getTime() - parse(a).getTime()) / DAY)

export function mondayOf(today: string): string {
  const d = parse(today)
  const back = (d.getDay() + 6) % 7
  return addDays(today, -back)
}

export function newPlan(conceptIds: string[], today: string): Plan {
  const first = conceptIds.slice(0, SPRINT_SIZE)
  const start = mondayOf(today)
  return {
    sprints: [{ id: 'S1', start, end: addDays(start, SPRINT_DAYS - 1), goal: 'Hiểu các khái niệm nền tảng của Scrum', items: first }],
    backlog: conceptIds.slice(SPRINT_SIZE),
    status: {}
  }
}

export const currentSprint = (plan: Plan): Sprint => plan.sprints[plan.sprints.length - 1]

/** Sprint kế tiếp lấy SPRINT_SIZE mục đầu Backlog, bắt đầu ngay sau Sprint trước. */
export function startNextSprint(plan: Plan): Plan {
  if (!plan.backlog.length) return plan
  const last = currentSprint(plan)
  const start = addDays(last.end, 1)
  const items = plan.backlog.slice(0, SPRINT_SIZE)
  const s: Sprint = { id: `S${plan.sprints.length + 1}`, start, end: addDays(start, SPRINT_DAYS - 1), goal: '', items }
  return { ...plan, sprints: [...plan.sprints, s], backlog: plan.backlog.slice(SPRINT_SIZE) }
}

export function moveToSprint(plan: Plan, conceptId: string): Plan {
  const cur = currentSprint(plan)
  if (cur.items.includes(conceptId)) return plan
  const sprints = plan.sprints.map((s) => (s === cur ? { ...s, items: [...s.items, conceptId] } : s))
  return { ...plan, sprints, backlog: plan.backlog.filter((x) => x !== conceptId) }
}
export function moveToBacklog(plan: Plan, conceptId: string, at?: number): Plan {
  const cur = currentSprint(plan)
  const sprints = plan.sprints.map((s) => (s === cur ? { ...s, items: s.items.filter((x) => x !== conceptId) } : s))
  const rest = plan.backlog.filter((x) => x !== conceptId)
  rest.splice(at ?? rest.length, 0, conceptId)
  return { ...plan, sprints, backlog: rest }
}
export function reorderBacklog(plan: Plan, conceptId: string, to: number): Plan {
  const rest = plan.backlog.filter((x) => x !== conceptId)
  rest.splice(Math.max(0, Math.min(rest.length, to)), 0, conceptId)
  return { ...plan, backlog: rest }
}

export interface LessonInfo {
  viewed: number
  due: number
  level: 0 | 1 | 2 | 3
}
export function lessonStatus(info: LessonInfo, override?: LessonStatus): LessonStatus {
  if (override) return override
  if (info.level >= 3) return 'done'
  if (info.viewed > 0 && info.due > 0) return 'review'
  if (info.viewed > 0) return 'doing'
  return 'todo'
}

/** Lần đầu mỗi thẻ được trả lời Good/Easy → thẻ "đã nhớ". Trả Map cardId → ngày. */
export function firstKnown(answers: AnswerLog[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const a of answers) if (a.grade !== 'again' && !m.has(a.cardId)) m.set(a.cardId, dateStr(new Date(a.t)))
  return m
}

export interface Burndown {
  days: string[]
  remaining: (number | null)[]
  ideal: number[]
  total: number
}
export function burndown(sprint: Sprint, cardsOf: (conceptId: string) => Card[], answers: AnswerLog[], today: string): Burndown {
  const ids = new Set(sprint.items.flatMap((c) => cardsOf(c).map((x) => x.id)))
  const known = firstKnown(answers)
  const total = ids.size
  const days = Array.from({ length: SPRINT_DAYS + 1 }, (_, i) => addDays(sprint.start, i))
  const remaining = days.map((d) => {
    if (d > today) return null
    let k = 0
    for (const id of ids) {
      const kd = known.get(id)
      if (kd && kd <= d) k++
    }
    return total - k
  })
  const ideal = days.map((_, i) => Math.round(total * (1 - i / SPRINT_DAYS)))
  return { days, remaining, ideal, total }
}

export function velocity(plan: Plan, cardsOf: (conceptId: string) => Card[], answers: AnswerLog[]): { id: string; done: number }[] {
  const known = firstKnown(answers)
  return plan.sprints.map((s) => {
    const ids = new Set(s.items.flatMap((c) => cardsOf(c).map((x) => x.id)))
    let done = 0
    for (const [id, d] of known) if (ids.has(id) && d >= s.start && d <= s.end) done++
    return { id: s.id, done }
  })
}

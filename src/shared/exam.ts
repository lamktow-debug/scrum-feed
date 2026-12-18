// Bài kiểm tra tổng hợp: chọn câu, chấm điểm. Hàm thuần.
import type { Card, ExamResult, QuestionCard } from './types.ts'
import { isWeak, type Mastery } from './mastery.ts'
import type { Rng } from './scheduler.ts'

export const EXAM_SIZES = [20, 30] as const
export const EXAM_REMIND_DAYS = 7
export const EXAM_REMIND_CARDS = 150

export function isQuestion(c: Card): c is QuestionCard {
  return c.type === 'quiz' || c.type === 'scenario'
}

function shuffle<T>(a: T[], rng: Rng): T[] {
  const r = a.slice()
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/**
 * Chọn `size` câu từ quiz + scenario, cân bằng theo khái niệm (mỗi vòng mỗi khái niệm 1 câu,
 * khái niệm yếu được thêm lượt), ưu tiên khái niệm yếu nhưng vẫn phủ rộng.
 */
export function buildExam(
  size: number,
  cards: Card[],
  mastery: Record<string, Mastery>,
  rng: Rng = Math.random
): QuestionCard[] {
  const qs = cards.filter(isQuestion)
  const byConcept = new Map<string, QuestionCard[]>()
  for (const c of shuffle(qs, rng)) {
    const arr = byConcept.get(c.conceptId) ?? []
    arr.push(c)
    byConcept.set(c.conceptId, arr)
  }
  const picked: QuestionCard[] = []
  const order = shuffle([...byConcept.keys()], rng).sort((a, b) => {
    const wa = isWeak(mastery[a]) ? 0 : 1
    const wb = isWeak(mastery[b]) ? 0 : 1
    return wa - wb
  })
  let guard = 0
  while (picked.length < size && guard++ < 50) {
    let progressed = false
    for (const id of order) {
      const arr = byConcept.get(id)!
      const turns = isWeak(mastery[id]) ? 2 : 1
      for (let t = 0; t < turns && arr.length && picked.length < size; t++) {
        picked.push(arr.shift()!)
        progressed = true
      }
    }
    if (!progressed) break
  }
  return shuffle(picked, rng)
}

export function gradeExam(
  answers: { card: QuestionCard; correct: boolean }[],
  now: number = Date.now()
): ExamResult {
  const perConcept: ExamResult['perConcept'] = {}
  let correct = 0
  for (const a of answers) {
    const p = (perConcept[a.card.conceptId] ??= { correct: 0, total: 0 })
    p.total++
    if (a.correct) {
      p.correct++
      correct++
    }
  }
  const weak = Object.entries(perConcept)
    .filter(([, v]) => v.correct / v.total < 0.6)
    .map(([k]) => k)
  return { t: now, total: answers.length, correct, perConcept, weak }
}

/** Nhắc làm bài khi đã 7 ngày chưa kiểm tra hoặc đã xem >= 150 thẻ kể từ lần kiểm tra gần nhất. */
export function shouldRemindExam(p: {
  createdAt: number
  lastExamAt: number | null
  seenSinceExam: number
}, now: number = Date.now()): boolean {
  const base = p.lastExamAt ?? p.createdAt
  const days = (now - base) / 86_400_000
  return days >= EXAM_REMIND_DAYS || p.seenSinceExam >= EXAM_REMIND_CARDS
}

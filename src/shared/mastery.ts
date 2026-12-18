// Độ thành thạo theo khái niệm. Hàm thuần.
import type { AnswerLog, Card, Concept, SrsState } from './types.ts'

export const W_ACCURACY = 0.6
export const W_MATURE = 0.4
export const RECENT_N = 10
export const MATURE_DAYS = 7

export interface Mastery {
  conceptId: string
  /** 0..1 */
  score: number
  /** số lần trả lời đã ghi nhận */
  attempts: number
  /** độ chính xác 10 lần gần nhất (0..1) */
  accuracy: number
  /** tỷ lệ thẻ có interval >= 7 ngày (0..1) */
  matureRatio: number
  /** 0 = chưa học, 1..3 = các mức màu còn lại (4 mức tổng) */
  level: 0 | 1 | 2 | 3
}

export function levelOf(score: number, attempts: number): 0 | 1 | 2 | 3 {
  if (attempts === 0) return 0
  if (score < 0.4) return 1
  if (score < 0.75) return 2
  return 3
}

export function conceptMastery(
  conceptId: string,
  cardsOfConcept: Card[],
  answers: AnswerLog[],
  srs: Record<string, SrsState>
): Mastery {
  const recent = answers.filter((a) => a.conceptId === conceptId).slice(-RECENT_N)
  const attempts = answers.filter((a) => a.conceptId === conceptId).length
  const accuracy = recent.length ? recent.filter((a) => a.grade !== 'again').length / recent.length : 0
  const total = cardsOfConcept.length
  const mature = cardsOfConcept.filter((c) => (srs[c.id]?.interval ?? 0) >= MATURE_DAYS).length
  const matureRatio = total ? mature / total : 0
  const score = attempts === 0 ? 0 : W_ACCURACY * accuracy + W_MATURE * matureRatio
  return { conceptId, score, attempts, accuracy, matureRatio, level: levelOf(score, attempts) }
}

export function allMastery(
  concepts: Concept[],
  cards: Card[],
  answers: AnswerLog[],
  srs: Record<string, SrsState>
): Record<string, Mastery> {
  const out: Record<string, Mastery> = {}
  for (const c of concepts) {
    out[c.id] = conceptMastery(c.id, cards.filter((x) => x.conceptId === c.id), answers, srs)
  }
  return out
}

/** Khái niệm yếu: đã có trả lời và điểm < 0.6. */
export function isWeak(m: Mastery | undefined): boolean {
  return !!m && m.attempts > 0 && m.score < 0.6
}

// SM-2 rút gọn, hàm thuần. Ngày tính theo giờ địa phương (chuỗi YYYY-MM-DD).
import type { Grade, SrsAlgorithm, SrsState } from './types.ts'
import { bootstrap, initDifficulty, initStability, intervalFor, nextDifficulty, nextStability, retrievability } from './fsrs.ts'

export const MIN_EASE = 1.3
export const START_EASE = 2.5

export function dateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  // dùng giờ trưa địa phương để tránh lệch do DST
  return dateStr(new Date(y, m - 1, d + days, 12))
}

export function newState(today: string): SrsState {
  return { ease: START_EASE, interval: 0, reps: 0, due: today, lapses: 0, lastGrade: null, goodStreak: 0 }
}

/**
 * Ghi nhận một lần trả lời.
 * again: reps=0, interval=1, ease-0.2 (>=1.3), lapses+1.
 * good/easy: reps+1; lần 1 -> 1 ngày, lần 2 -> 3 ngày, sau đó round(interval*ease).
 * easy: thêm x1.3 (luôn dài hơn good ít nhất 1 ngày).
 */
export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number)
  const [y2, m2, d2] = b.split('-').map(Number)
  return Math.round((new Date(y2, m2 - 1, d2, 12).getTime() - new Date(y1, m1 - 1, d1, 12).getTime()) / 86_400_000)
}

/** FSRS: giữ nguyên các trường SM-2 (ease, reps, lapses...) để đổi thuật toán không mất dữ liệu. */
function reviewFsrs(prev: SrsState | undefined, grade: Grade, today: string): SrsState {
  const base = prev ?? newState(today)
  let stability: number
  let difficulty: number
  if (prev && prev.reps > 0 && prev.stability === undefined) {
    const b = bootstrap(prev.interval, prev.ease)
    stability = b.s
    difficulty = b.d
  } else {
    stability = base.stability ?? initStability(grade)
    difficulty = base.difficulty ?? initDifficulty(grade)
  }
  const first = !prev || (prev.reps === 0 && prev.lastGrade === null)
  if (first) {
    stability = initStability(grade)
    difficulty = initDifficulty(grade)
  } else {
    const last = base.lastReview ?? (base.interval ? addDays(base.due, -base.interval) : today)
    const elapsed = Math.max(0, daysBetween(last, today))
    const r = retrievability(elapsed, stability)
    stability = nextStability(difficulty, stability, r, grade)
    difficulty = nextDifficulty(difficulty, grade)
  }
  const interval = grade === 'again' ? 1 : intervalFor(stability)
  const failed = grade === 'again'
  return {
    ease: failed ? Math.max(MIN_EASE, round2(base.ease - 0.2)) : base.ease,
    interval,
    reps: failed ? 0 : base.reps + 1,
    due: addDays(today, interval),
    lapses: base.lapses + (failed ? 1 : 0),
    lastGrade: grade,
    goodStreak: failed ? 0 : base.goodStreak + 1,
    stability,
    difficulty,
    lastReview: today
  }
}

export function review(prev: SrsState | undefined, grade: Grade, today: string, algo: SrsAlgorithm = 'sm2'): SrsState {
  if (algo === 'fsrs') return reviewFsrs(prev, grade, today)
  const s = prev ?? newState(today)
  if (grade === 'again') {
    const ease = Math.max(MIN_EASE, round2(s.ease - 0.2))
    return { ease, interval: 1, reps: 0, due: addDays(today, 1), lapses: s.lapses + 1, lastGrade: 'again', goodStreak: 0, lastReview: today }
  }
  const reps = s.reps + 1
  let interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(1, Math.round(s.interval * s.ease))
  if (grade === 'easy') interval = Math.max(interval + 1, Math.round(interval * 1.3))
  return {
    ease: s.ease,
    interval,
    reps,
    due: addDays(today, interval),
    lapses: s.lapses,
    lastGrade: grade,
    goodStreak: s.goodStreak + 1,
    lastReview: today
  }
}

export function isDue(s: SrsState | undefined, today: string): boolean {
  return !!s && s.due <= today
}

/** Nút "Dễ" chỉ hiện khi thẻ đã đúng 2 lần liên tiếp. */
export function canEasy(s: SrsState | undefined): boolean {
  return !!s && s.goodStreak >= 2
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

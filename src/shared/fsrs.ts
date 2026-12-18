// FSRS-4.5 rút gọn (ba mức Again / Good / Easy). Hàm thuần. Tham số mặc định của FSRS-4.5.
import type { Grade } from './types.ts'

export const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755]
export const DECAY = -0.5
export const FACTOR = 19 / 81
export const DESIRED_RETENTION = 0.9
export const MAX_INTERVAL = 36500

const G: Record<Grade, number> = { again: 1, good: 3, easy: 4 }
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))

/** Xác suất nhớ sau t ngày với độ ổn định s. */
export function retrievability(t: number, s: number): number {
  return Math.pow(1 + (FACTOR * t) / s, DECAY)
}

/** Số ngày để xác suất nhớ giảm xuống `r`. Với r = 0.9 thì bằng s. */
export function intervalFor(s: number, r: number = DESIRED_RETENTION): number {
  const days = (s / FACTOR) * (Math.pow(r, 1 / DECAY) - 1)
  return clamp(Math.round(days), 1, MAX_INTERVAL)
}

export const initStability = (g: Grade): number => Math.max(0.1, W[G[g] - 1])
export const initDifficulty = (g: Grade): number => clamp(W[4] - (G[g] - 3) * W[5], 1, 10)

export function nextDifficulty(d: number, g: Grade): number {
  const next = d - W[6] * (G[g] - 3)
  return clamp(W[7] * initDifficulty('good') + (1 - W[7]) * next, 1, 10)
}

export function nextStability(d: number, s: number, r: number, g: Grade): number {
  if (g === 'again') {
    return Math.max(0.1, Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14])))
  }
  const easyBonus = g === 'easy' ? W[16] : 1
  return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * easyBonus)
}

/** Ước lượng (S, D) từ trạng thái SM-2 cũ khi người dùng đổi thuật toán. */
export function bootstrap(interval: number, ease: number): { s: number; d: number } {
  const e = clamp(ease, 1.3, 2.5)
  return { s: Math.max(1, interval), d: clamp(9 - ((e - 1.3) / 1.2) * 4, 1, 10) }
}

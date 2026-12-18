// Bộ lập lịch feed/phiên. Hàm thuần (nhận rng để test được).
import type { Card, Progress } from './types.ts'
import { isDue } from './srs.ts'
import { isWeak, type Mastery } from './mastery.ts'

export type Rng = () => number

export const SESSION_SIZE = { quick: 12, standard: 40 } as const
export const MAX_DUE_RATIO = 0.4
export const WEAK_RATIO = 0.2

export interface BuildOpts {
  size: number
  cards: Card[]
  progress: Progress
  mastery: Record<string, Mastery>
  /** thứ tự khái niệm theo lộ trình (concepts.json) */
  conceptOrder: string[]
  today: string
  rng?: Rng
  /** id đã hiện trong phiên (loại trừ) */
  exclude?: Set<string>
  /** chỉ lấy thẻ của một khái niệm ("Ôn khái niệm này") */
  onlyConcept?: string
  /** lọc thêm theo điều kiện tuỳ ý (loại thẻ, nhiều khái niệm...) */
  filter?: (c: Card) => boolean
  /** chỉ thẻ đến hạn ("Ôn hôm nay") */
  onlyDue?: boolean
}

function shuffle<T>(a: T[], rng: Rng): T[] {
  const r = a.slice()
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** Chọn ra danh sách "đơn vị" (thẻ lẻ hoặc cặp hook→nextId) theo ưu tiên. */
export function pickUnits(o: BuildOpts): Card[][] {
  const rng = o.rng ?? Math.random
  const exclude = o.exclude ?? new Set<string>()
  const byId = new Map(o.cards.map((c) => [c.id, c]))
  const targetOf = new Set<string>()
  for (const c of o.cards) if ((c.type === 'concept' || c.type === 'didyouknow') && c.nextId) targetOf.add(c.nextId)

  let pool = o.cards.filter((c) => !exclude.has(c.id))
  if (o.onlyConcept) pool = pool.filter((c) => c.conceptId === o.onlyConcept)
  if (o.filter) pool = pool.filter(o.filter)
  const srs = o.progress.srs
  const order = new Map(o.conceptOrder.map((id, i) => [id, i]))

  const unitOf = (c: Card): Card[] => {
    if ((c.type === 'concept' || c.type === 'didyouknow') && c.nextId) {
      const n = byId.get(c.nextId)
      if (n && !exclude.has(n.id)) return [c, n]
    }
    return [c]
  }
  const used = new Set<string>()
  const units: Card[][] = []
  const take = (c: Card): boolean => {
    if (used.has(c.id)) return false
    const u = unitOf(c)
    if (u.some((x) => used.has(x.id))) return false
    u.forEach((x) => used.add(x.id))
    units.push(u)
    return true
  }
  const budget = () => units.reduce((n, u) => n + u.length, 0)

  // (a) SRS đến hạn, tối đa 40% phiên (quá hạn lâu nhất trước)
  const due = pool
    .filter((c) => isDue(srs[c.id], o.today))
    .sort((a, b) => (srs[a.id].due < srs[b.id].due ? -1 : srs[a.id].due > srs[b.id].due ? 1 : 0))
  if (o.onlyDue) {
    for (const c of due) {
      if (budget() >= o.size) break
      take(c)
    }
    return units
  }
  const dueCap = Math.floor(o.size * MAX_DUE_RATIO)
  for (const c of due) {
    if (budget() >= dueCap) break
    take(c)
  }

  // (c) khái niệm yếu: ~20% phiên
  const weakCap = budget() + Math.round(o.size * WEAK_RATIO)
  const weakCards = shuffle(
    pool.filter((c) => !used.has(c.id) && !targetOf.has(c.id) && isWeak(o.mastery[c.conceptId])),
    rng
  )
  if (!o.onlyConcept) {
    for (const c of weakCards) {
      if (budget() >= weakCap) break
      take(c)
    }
  }

  // (b) thẻ mới theo lộ trình khái niệm
  const fresh = pool
    .filter((c) => !used.has(c.id) && !srs[c.id] && !targetOf.has(c.id))
    .sort((a, b) => {
      const v = Math.min(1, o.progress.viewed[a.id] ?? 0) - Math.min(1, o.progress.viewed[b.id] ?? 0)
      if (v !== 0) return v
      const d = (order.get(a.conceptId) ?? 99) - (order.get(b.conceptId) ?? 99)
      return d !== 0 ? d : a.difficulty - b.difficulty || rng() - 0.5
    })
  for (const c of fresh) {
    if (budget() >= o.size) break
    take(c)
  }
  // thẻ đích của hook chưa đứng sau thẻ nguồn: coi như thẻ mới (nếu hết thẻ khác)
  if (budget() < o.size) {
    const rest = shuffle(
      pool.filter((c) => !used.has(c.id) && !srs[c.id]),
      rng
    )
    for (const c of rest) {
      if (budget() >= o.size) break
      take(c)
    }
  }
  // còn thiếu: thẻ đã học, chưa đến hạn, ưu tiên hạn gần nhất
  if (budget() < o.size && !o.onlyConcept) {
    const later = pool
      .filter((c) => !used.has(c.id) && srs[c.id])
      .sort((a, b) => (srs[a.id].due < srs[b.id].due ? -1 : 1))
    for (const c of later) {
      if (budget() >= o.size) break
      take(c)
    }
  } else if (budget() < o.size) {
    for (const c of shuffle(pool.filter((c) => !used.has(c.id)), rng)) {
      if (budget() >= o.size) break
      take(c)
    }
  }
  return units
}

/**
 * Sắp xếp xen kẽ: không 3 thẻ cùng loại liên tiếp; không 2 thẻ cùng khái niệm liên tiếp
 * (trừ trong cặp hook→nextId). Tham lam, ưu tiên giữ thứ tự ưu tiên ban đầu.
 */
export function interleave(units: Card[][], prevTail: Card[] = []): Card[] {
  const base = prevTail.length
  const violatesWith = (out: Card[], u: Card[]): boolean => {
    let tail = out
    for (const c of u) {
      const last = tail[tail.length - 1]
      const last2 = tail[tail.length - 2]
      const inPair = u.length > 1 && c !== u[0]
      if (last && last.conceptId === c.conceptId && !inPair) return true
      if (last && last2 && last.type === c.type && last2.type === c.type) return true
      tail = [...tail, c]
    }
    return false
  }

  // Tìm thứ tự thỏa cả hai ràng buộc bằng quay lui (giới hạn số nút); ưu tiên giữ thứ tự gốc
  // và đổi loại thẻ so với thẻ trước.
  const out: Card[] = [...prevTail]
  const rest = units.slice()
  let nodes = 0
  const dfs = (): boolean => {
    if (!rest.length) return true
    if (++nodes > 40000) return false
    const last = out[out.length - 1]
    const order = rest.map((_, i) => i).sort((a, b) => Number(rest[a][0].type === last?.type) - Number(rest[b][0].type === last?.type) || a - b)
    for (const i of order) {
      const u = rest[i]
      if (violatesWith(out, u)) continue
      rest.splice(i, 1)
      out.push(...u)
      if (dfs()) return true
      out.length -= u.length
      rest.splice(i, 0, u)
    }
    return false
  }
  if (dfs()) return out.slice(base)

  // Không có thứ tự hợp lệ (ví dụ chỉ có một khái niệm): xếp tham lam, vi phạm ít nhất có thể.
  const g: Card[] = [...prevTail]
  const left = units.slice()
  while (left.length) {
    let idx = left.findIndex((u) => !violatesWith(g, u))
    if (idx < 0) idx = 0
    g.push(...left.splice(idx, 1)[0])
  }
  return g.slice(base)
}

export function buildSession(o: BuildOpts): Card[] {
  return interleave(pickUnits(o))
}

/** Vị trí chèn lại thẻ "Again" trong cùng phiên: sau 3–5 thẻ. */
export function requeueIndex(currentIndex: number, listLength: number, rng: Rng = Math.random): number {
  const gap = 3 + Math.floor(rng() * 3)
  return Math.min(listLength, currentIndex + 1 + gap)
}

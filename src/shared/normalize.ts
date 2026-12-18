// Chuẩn hoá chuỗi + định vị quote. DÙNG CHUNG cho validate-content (Node) và PDF viewer (renderer).
// Chỉ dùng cú pháp "erasable" để Node chạy trực tiếp file .ts.

export interface NormChar {
  /** chỉ số mảnh (piece) chứa ký tự gốc */
  piece: number
  /** offset bắt đầu trong mảnh gốc */
  start: number
  /** offset kết thúc (loại trừ) trong mảnh gốc */
  end: number
}

export interface NormResult {
  text: string
  map: NormChar[]
}

const HYPHENS = /[‐‑‒–—―−­]/
const DQUOTES = /[“”„‟«»″]/
const SQUOTES = /[‘’‚‛′ʼ]/
const ZERO_WIDTH = /[​‌‍﻿]/
const COMBINING = /[̀-ͯ]/

function mapChar(c: string): string {
  if (ZERO_WIDTH.test(c)) return ''
  if (c === '­') return ''
  if (HYPHENS.test(c)) return '-'
  if (DQUOTES.test(c)) return '"'
  if (SQUOTES.test(c)) return "'"
  if (c === '…') return '...'
  if (/\s/.test(c) || c === ' ') return ' '
  return c.toLowerCase()
}

/**
 * Chuẩn hoá danh sách mảnh text thành MỘT chuỗi, kèm bảng ánh xạ từng ký tự chuẩn hoá
 * về (mảnh, offset gốc). Quy tắc: NFC, gạch nối/dấu nháy đặc biệt về dạng cơ bản,
 * gộp khoảng trắng (kể cả xuống dòng), không phân biệt hoa thường.
 * Caller chèn mảnh " " để biểu diễn nối dòng; mảnh đó có piece index riêng.
 */
export function normalizeWithMap(pieces: string[]): NormResult {
  let text = ''
  const map: NormChar[] = []
  for (let p = 0; p < pieces.length; p++) {
    const s = pieces[p]
    let i = 0
    while (i < s.length) {
      // gom ký tự + dấu kết hợp để NFC không làm lệch offset
      let j = i + 1
      while (j < s.length && COMBINING.test(s[j])) j++
      const cluster = s.slice(i, j).normalize('NFC')
      for (const ch of cluster) {
        const m = mapChar(ch)
        for (const out of m) {
          if (out === ' ' && (text.length === 0 || text[text.length - 1] === ' ')) continue
          text += out
          map.push({ piece: p, start: i, end: j })
        }
      }
      i = j
    }
  }
  return { text, map }
}

/** Chuẩn hoá một chuỗi đơn (dùng cho quote và text trang), đã trim. */
export function normalizeText(s: string): string {
  return normalizeWithMap([s]).text.trim()
}

export interface QuoteLocation {
  startPiece: number
  startOffset: number
  endPiece: number
  endOffset: number
  /** các chỉ số mảnh bị phủ (đầu → cuối) */
  firstIndex: number
  lastIndex: number
}

/** Tìm quote trong danh sách mảnh; trả về vị trí đầu/cuối trong mảnh gốc hoặc null. */
export function locateQuote(pieces: string[], quote: string): QuoteLocation | null {
  const q = normalizeText(quote)
  if (!q) return null
  const { text, map } = normalizeWithMap(pieces)
  const idx = text.indexOf(q)
  if (idx < 0) return null
  const first = map[idx]
  const last = map[idx + q.length - 1]
  return {
    startPiece: first.piece,
    startOffset: first.start,
    endPiece: last.piece,
    endOffset: last.end,
    firstIndex: idx,
    lastIndex: idx + q.length - 1
  }
}

/** Quote có nằm trong text (đã nối các dòng) của trang không. */
export function quoteInText(pageText: string, quote: string): boolean {
  const q = normalizeText(quote)
  return q.length > 0 && normalizeText(pageText).includes(q)
}

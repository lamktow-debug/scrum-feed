import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { normalizeText, normalizeWithMap, locateQuote, quoteInText } from '../src/shared/normalize.ts'

interface Page { page: number; text: string; lines: string[] }
const pages: Page[] = JSON.parse(readFileSync(new URL('../build/pdf-pages.json', import.meta.url), 'utf8'))
const byNo = (n: number) => pages.find((p) => p.page === n)!

describe('normalizeText', () => {
  it('NFC', () => {
    const decomposed = 'Scrum Hấ'.normalize('NFD')
    expect(normalizeText(decomposed)).toBe(normalizeText(decomposed.normalize('NFC')))
    expect(normalizeText('é')).toBe('é')
  })
  it('gạch nối ‐ – → -', () => {
    expect(normalizeText('a‐b–c—d')).toBe('a-b-c-d')
  })
  it('nháy kép cong → "', () => {
    expect(normalizeText('“hi”')).toBe('"hi"')
  })
  it('gộp khoảng trắng và xuống dòng, trim', () => {
    expect(normalizeText('  a \n\n  b\t c  ')).toBe('a b c')
  })
  it('không phân biệt hoa thường', () => {
    expect(normalizeText('Hướng DẪN Scrum')).toBe('hướng dẫn scrum')
  })
  it('normalizeWithMap: map cùng độ dài text', () => {
    const r = normalizeWithMap(['Ab', ' ', 'cD'])
    expect(r.text).toBe('ab cd')
    expect(r.map).toHaveLength(r.text.length)
    expect(r.map[3].piece).toBe(2)
  })
})

describe('locateQuote', () => {
  const pieces = ['Scrum là một khung', ' ', 'làm việc nhẹ', ' ', 'giúp tạo giá trị']
  it('trong một mảnh', () => {
    const l = locateQuote(pieces, 'KHUNG')!
    expect(l.startPiece).toBe(0)
    expect(l.endPiece).toBe(0)
    expect(pieces[0].slice(l.startOffset, l.endOffset).toLowerCase()).toBe('khung')
  })
  it('kéo qua nhiều mảnh/dòng', () => {
    const l = locateQuote(pieces, 'một khung làm việc nhẹ giúp')!
    expect(l.startPiece).toBe(0)
    expect(l.endPiece).toBe(4)
    expect(pieces[0].slice(l.startOffset)).toBe('một khung')
    expect(pieces[4].slice(0, l.endOffset)).toBe('giúp')
    expect(l.firstIndex).toBeLessThan(l.lastIndex)
  })
  it('quote có xuống dòng và gạch nối đặc biệt', () => {
    expect(locateQuote(['a-b c', ' ', 'd'], 'a–b\nc d')).not.toBeNull()
  })
  it('null khi không có hoặc rỗng', () => {
    expect(locateQuote(pieces, 'không tồn tại')).toBeNull()
    expect(locateQuote(pieces, '   ')).toBeNull()
  })
})

describe('quote thật từ build/pdf-pages.json', () => {
  const real: [number, string][] = [
    [1, 'Hướng Dẫn Tối Hậu về Scrum: Những Quy Luật của Cuộc Chơi'],
    [2, 'Chúng tôi phát triển Scrum vào đầu những năm 1990.'],
    [2, 'Chúng tôi đã viết phiên bản đầu tiên của Hướng Dẫn Scrum vào năm 2010'],
    [5, 'Sự minh bạch là tiền đề của Sự kiểm tra.'],
    [5, 'Kiểm tra mà không có sự minh bạch thì sẽ là sai lầm và phí phạm.']
  ]
  it.each(real)('quote nằm đúng trang %i', (n, q) => {
    expect(quoteInText(byNo(n).text, q)).toBe(true)
    // các dòng phải được nối bằng mảnh " " (như viewer làm) để quote kéo qua dòng định vị được
    const joined = byNo(n).lines.flatMap((l, i) => (i ? [' ', l] : [l]))
    expect(locateQuote(joined, q)).not.toBeNull()
  })
  it('quote sai trang thì false', () => {
    expect(quoteInText(byNo(1).text, real[1][1])).toBe(false)
    expect(quoteInText(byNo(2).text, real[3][1])).toBe(false)
    expect(quoteInText(byNo(5).text, real[1][1])).toBe(false)
  })
  it('quote bịa false, quote rỗng false', () => {
    expect(quoteInText(byNo(2).text, 'câu này không hề có trong sách')).toBe(false)
    expect(quoteInText(byNo(2).text, '')).toBe(false)
  })
})

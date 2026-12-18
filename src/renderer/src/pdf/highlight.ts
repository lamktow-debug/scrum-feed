// Định vị quote trong text layer và vẽ highlight (overlay tuyệt đối, pointer-events: none).
import { locateQuote } from '@shared/normalize'
import type { PageRender } from './pdfDoc'

export interface Highlight {
  group: HTMLElement
  /** bounding box của các hình chữ nhật theo toạ độ của wrap trang */
  box: { top: number; bottom: number }
  found: boolean
}

interface Rect {
  left: number
  top: number
  width: number
  height: number
}

/** Gộp các rect cùng một dòng (chồng lấn dọc) thành một. */
function mergeLines(rects: Rect[]): Rect[] {
  const sorted = rects.filter((r) => r.width > 0.5 && r.height > 0.5).sort((a, b) => a.top - b.top || a.left - b.left)
  const lines: Rect[] = []
  for (const r of sorted) {
    const l = lines[lines.length - 1]
    const overlap = l ? Math.min(l.top + l.height, r.top + r.height) - Math.max(l.top, r.top) : 0
    if (l && overlap > Math.min(l.height, r.height) * 0.5) {
      const left = Math.min(l.left, r.left)
      const right = Math.max(l.left + l.width, r.left + r.width)
      const top = Math.min(l.top, r.top)
      const bottom = Math.max(l.top + l.height, r.top + r.height)
      Object.assign(l, { left, top, width: right - left, height: bottom - top })
    } else lines.push({ ...r })
  }
  return lines
}

function makeGroup(wrap: HTMLElement, rects: Rect[], text: string, soft: boolean): HTMLElement {
  const group = document.createElement('div')
  group.className = 'pdf-hl-group' + (soft ? ' soft' : '')
  group.dataset.testid = 'pdf-highlight'
  group.setAttribute('data-testid', 'pdf-highlight')
  group.dataset.text = text
  group.dataset.soft = soft ? '1' : '0'
  for (const r of rects) {
    const d = document.createElement('div')
    d.className = 'pdf-hl'
    d.style.cssText = `left:${r.left - 2}px;top:${r.top - 1}px;width:${r.width + 4}px;height:${r.height + 2}px`
    group.appendChild(d)
  }
  wrap.appendChild(group)
  return group
}

export function clearHighlights(root: ParentNode): void {
  root.querySelectorAll('.pdf-hl-group').forEach((n) => n.remove())
}

/** Vẽ highlight cho quote trong trang đã render. found=false nếu rơi vào fallback (nhạt cả khối). */
export function drawHighlight(wrap: HTMLElement, render: PageRender, quote: string): Highlight {
  const { pieces, spans } = render.text
  const loc = locateQuote(pieces, quote)
  const base = wrap.getBoundingClientRect()
  const rel = (r: DOMRect): Rect => ({ left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height })
  if (loc) {
    const a = spans[loc.startPiece]?.firstChild
    const b = spans[loc.endPiece]?.firstChild
    if (a && b) {
      const range = document.createRange()
      range.setStart(a, Math.min(loc.startOffset, (a.textContent ?? '').length))
      range.setEnd(b, Math.min(loc.endOffset, (b.textContent ?? '').length))
      const rects = mergeLines(Array.from(range.getClientRects()).map(rel))
      if (rects.length) {
        const group = makeGroup(wrap, rects, range.toString(), false)
        return { group, box: { top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.top + r.height)) }, found: true }
      }
    }
  }
  // Fallback: khối text của trang, nhạt
  const all = spans.filter((s): s is HTMLElement => !!s).map((s) => rel(s.getBoundingClientRect()))
  const rects = mergeLines(all)
  const top = rects.length ? Math.min(...rects.map((r) => r.top)) : 0
  const bottom = rects.length ? Math.max(...rects.map((r) => r.top + r.height)) : 0
  const block: Rect[] = rects.length
    ? [{ left: Math.min(...rects.map((r) => r.left)), top, width: Math.max(...rects.map((r) => r.left + r.width)) - Math.min(...rects.map((r) => r.left)), height: bottom - top }]
    : []
  const group = makeGroup(wrap, block, '', true)
  return { group, box: { top: 0, bottom: 0 }, found: false }
}

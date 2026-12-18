// Tải PDF, render từng trang (canvas + text layer) và ghi nhớ mảnh text để định vị quote.
import * as pdfjs from 'pdfjs-dist'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import pdfUrl from '@assets/scrum-guide.pdf?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export interface PageText {
  /** mảnh text (đã chèn " " ở cuối dòng) */
  pieces: string[]
  /** span tương ứng từng mảnh (null cho mảnh nối dòng) */
  spans: (HTMLElement | null)[]
}

export interface PageRender {
  scale: number
  text: PageText
  textLayer: HTMLElement
}

let docPromise: Promise<PDFDocumentProxy> | null = null
export function loadDoc(): Promise<PDFDocumentProxy> {
  docPromise ??= pdfjs.getDocument({ url: pdfUrl }).promise
  return docPromise
}

const renders = new Map<number, { scale: number; promise: Promise<PageRender> }>()

export function resetRenders(): void {
  renders.clear()
}

/** Render trang vào `wrap` (div.pdf-page). Trả về khi text layer đã xong. Trùng lặp được gộp. */
export function ensureRendered(pageNum: number, wrap: HTMLElement, scale: number): Promise<PageRender> {
  const cur = renders.get(pageNum)
  if (cur && Math.abs(cur.scale - scale) < 0.001) return cur.promise
  const promise = doRender(pageNum, wrap, scale)
  renders.set(pageNum, { scale, promise })
  return promise
}

async function doRender(pageNum: number, wrap: HTMLElement, scale: number): Promise<PageRender> {
  const doc = await loadDoc()
  const page: PDFPageProxy = await doc.getPage(pageNum)
  const viewport = page.getViewport({ scale })
  const dpr = window.devicePixelRatio || 1

  wrap.style.width = `${viewport.width}px`
  wrap.style.height = `${viewport.height}px`
  wrap.style.setProperty('--total-scale-factor', String(scale))
  wrap.style.setProperty('--scale-factor', String(scale))
  wrap.querySelectorAll('canvas, .textLayer').forEach((n) => n.remove())

  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(viewport.width * dpr)
  canvas.height = Math.floor(viewport.height * dpr)
  canvas.style.width = `${viewport.width}px`
  canvas.style.height = `${viewport.height}px`
  wrap.insertBefore(canvas, wrap.firstChild)
  const ctx = canvas.getContext('2d')!
  const renderTask = page.render({
    canvas,
    canvasContext: ctx,
    viewport,
    transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
  })

  const textContent = await page.getTextContent()
  const container = document.createElement('div')
  container.className = 'textLayer'
  wrap.appendChild(container)
  const layer = new pdfjs.TextLayer({ textContentSource: textContent, container, viewport })
  await layer.render()
  await renderTask.promise

  const strs = layer.textContentItemsStr
  const divs = layer.textDivs
  const items = (textContent.items as any[]).filter((i) => typeof i.str === 'string')
  const pieces: string[] = []
  const spans: (HTMLElement | null)[] = []
  for (let i = 0; i < strs.length; i++) {
    pieces.push(strs[i])
    spans.push(divs[i] ?? null)
    if (items[i]?.hasEOL) {
      pieces.push(' ')
      spans.push(null)
    }
  }
  return { scale, text: { pieces, spans }, textLayer: container }
}

export async function pageSizes(): Promise<{ w: number; h: number }[]> {
  const doc = await loadDoc()
  const out: { w: number; h: number }[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const v = (await doc.getPage(i)).getViewport({ scale: 1 })
    out.push({ w: v.width, h: v.height })
  }
  return out
}

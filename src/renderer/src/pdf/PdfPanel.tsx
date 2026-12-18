import { useCallback, useEffect, useRef, useState } from 'react'
import 'pdfjs-dist/web/pdf_viewer.css'
import './pdf.css'
import { useApp } from '../store'
import { clearHighlights, drawHighlight } from './highlight'
import { ensureRendered, loadDoc, pageSizes, resetRenders, type PageRender } from './pdfDoc'

const MIN_W = 360
const MAX_W = 900
const MAIN_MIN = 520

function sectionOf(page: number): string {
  if (page <= 1) return 'Bìa'
  if (page === 2) return 'Mục đích'
  if (page === 3) return 'Mục lục'
  if (page === 4) return 'Định nghĩa Scrum'
  if (page === 5) return 'Học thuyết và Giá trị'
  if (page === 6) return 'Scrum Team'
  if (page === 7) return 'Scrum Master, Sự kiện'
  if (page === 8) return 'Sprint, Sprint Planning'
  if (page === 9) return 'Sprint Planning, Daily Scrum'
  if (page === 10) return 'Sprint Review, Retrospective'
  if (page === 11) return 'Tạo phẩm, Product Backlog'
  if (page === 12) return 'Product Goal, Sprint Backlog'
  if (page === 13) return 'Increment, DoD'
  if (page === 14) return 'Lời kết'
  if (page === 15) return 'Thay đổi 2017 → 2020'
  return 'Về người dịch'
}

export function PdfPanel() {
  const open = useApp((s) => s.pdfOpen)
  const request = useApp((s) => s.pdfRequest)
  const width = useApp((s) => s.progress.settings.pdfPanelWidth)
  const zoom = useApp((s) => s.progress.settings.pdfZoom)
  const setPdfOpen = useApp((s) => s.setPdfOpen)
  const updateSettings = useApp((s) => s.updateSettings)
  const showToast = useApp((s) => s.showToast)

  const scrollRef = useRef<HTMLDivElement>(null)
  const wraps = useRef<(HTMLDivElement | null)[]>([])
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([])
  const [dragW, setDragW] = useState<number | null>(null)
  const [curPage, setCurPage] = useState(2)
  const [jump, setJump] = useState('')
  const scaleRef = useRef(1)
  // yêu cầu đang hiển thị: highlight giữ đến khi đóng panel hoặc sang câu khác
  const activeReq = useRef<{ page: number; quote: string } | null>(null)
  const hlScale = useRef(0)
  const opened = useRef(false)

  // Giữ cột feed rộng tối thiểu để thanh trên không bị che khi kéo panel PDF
  const [win, setWin] = useState(window.innerWidth)
  useEffect(() => {
    const f = () => setWin(window.innerWidth)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  const navW = document.querySelector('nav')?.getBoundingClientRect().width ?? 232
  const maxAllowed = Math.max(280, Math.min(MAX_W, win - navW - MAIN_MIN))
  const effW = Math.min(dragW ?? width, maxAllowed)
  const [avail, setAvail] = useState(0)
  const [settling, setSettling] = useState(false)
  const availRef = useRef(0)
  availRef.current = avail

  // đo bề rộng vùng cuộn để fit-width
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    // Chỉ render lại các trang sau khi độ rộng đã "yên" (hết kéo / hết animation trượt),
    // tránh vẽ lại canvas pdf.js ở mỗi khung hình gây giật.
    let t: number | undefined
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === 0) return
      if (availRef.current === 0) return setAvail(el.clientWidth)
      setSettling(true)
      window.clearTimeout(t)
      t = window.setTimeout(() => {
        setAvail(el.clientWidth)
        setSettling(false)
      }, 180)
    })
    ro.observe(el)
    return () => {
      window.clearTimeout(t)
      ro.disconnect()
    }
  }, [])

  // tải doc khi mở lần đầu
  useEffect(() => {
    if (open && !opened.current) {
      opened.current = true
      void pageSizes().then(setSizes)
    }
  }, [open])

  const scaleFor = useCallback(
    (w1: number) => Math.max(0.2, ((avail || 480) - 32) / w1) * zoom,
    [avail, zoom]
  )

  // Vẽ highlight (xoá cái cũ), cuộn để nó nằm giữa vùng nhìn. Highlight không tự mất.
  const drawAt = useCallback(
    (n: number, render: PageRender, quote: string, behavior: 'smooth' | 'auto', toast = false) => {
      const root = scrollRef.current
      const wrap = wraps.current[n - 1]
      if (!root || !wrap) return
      clearHighlights(root)
      const hl = drawHighlight(wrap, render, quote)
      hlScale.current = render.scale
      const target = hl.found ? wrap.offsetTop + (hl.box.top + hl.box.bottom) / 2 - root.clientHeight / 2 : wrap.offsetTop - 12
      root.scrollTo({ top: Math.max(0, target), behavior })
      if (toast && !hl.found) showToast('Không định vị được đúng dòng, đang hiện đúng trang.')
    },
    [showToast]
  )

  // placeholder size + lazy render theo viewport
  const visible = useRef(new Set<number>())
  const renderPage = useCallback(
    (n: number) => {
      const wrap = wraps.current[n - 1]
      const sz = sizes[n - 1]
      if (!wrap || !sz || (scrollRef.current?.clientWidth ?? 0) < 100) return Promise.resolve(null)
      const scale = scaleFor(sz.w)
      scaleRef.current = scale
      return ensureRendered(n, wrap, scale).then((r) => {
        wrap.dataset.ready = 'true'
        // đổi tỉ lệ (zoom, kéo độ rộng panel): vẽ lại highlight đúng chỗ và giữ nó ở giữa vùng nhìn
        const a = activeReq.current
        if (a && a.page === n && hlScale.current !== r.scale) drawAt(n, r, a.quote, 'auto')
        return r
      })
    },
    [sizes, scaleFor, drawAt]
  )

  useEffect(() => {
    const root = scrollRef.current
    if (!root || !sizes.length || avail < 100) return
    // kích thước placeholder
    sizes.forEach((sz, i) => {
      const wrap = wraps.current[i]
      if (!wrap) return
      const sc = scaleFor(sz.w)
      wrap.style.width = `${sz.w * sc}px`
      wrap.style.height = `${sz.h * sc}px`
      if (Math.abs((Number(wrap.dataset.scale) || 0) - sc) > 0.001) {
        wrap.dataset.scale = String(sc)
        wrap.dataset.ready = 'false'
      }
    })
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number((e.target as HTMLElement).dataset.page)
          if (e.isIntersecting) {
            visible.current.add(n)
            void renderPage(n)
          } else visible.current.delete(n)
        }
      },
      { root, rootMargin: '700px 0px' }
    )
    wraps.current.forEach((w) => w && io.observe(w))
    return () => io.disconnect()
  }, [sizes, avail, zoom, renderPage, scaleFor])

  // trang hiện tại theo cuộn
  const onScroll = useCallback(() => {
    const root = scrollRef.current
    if (!root) return
    const mid = root.scrollTop + root.clientHeight * 0.35
    let cur = 1
    wraps.current.forEach((w, i) => {
      if (w && w.offsetTop <= mid) cur = i + 1
    })
    setCurPage(cur)
  }, [])

  // Đóng panel: bỏ highlight và quên yêu cầu (mở lại bằng nút sách thì không còn highlight cũ)
  useEffect(() => {
    if (!open) {
      if (scrollRef.current) clearHighlights(scrollRef.current)
      activeReq.current = null
      hlScale.current = 0
    }
  }, [open])

  // openSource: xử lý yêu cầu mới
  useEffect(() => {
    if (!request) return
    const root = scrollRef.current!
    clearHighlights(root) // dọn highlight cũ ngay
    activeReq.current = { page: request.page, quote: request.quote }
    hlScale.current = 0
    let cancelled = false
    ;(async () => {
      await loadDoc()
      // đợi layout (panel đang trượt ra) và placeholder
      for (let i = 0; i < 80 && !cancelled; i++) {
        if (root.clientWidth > 300 && sizes.length) break
        await new Promise((r) => setTimeout(r, 50))
      }
      const sz = sizes[request.page - 1]
      const wrap = wraps.current[request.page - 1]
      if (cancelled || !wrap || !sz) return
      // cuộn tới trang trước để đảm bảo render + vị trí gần đúng
      const render = await ensureRendered(request.page, wrap, scaleFor(sz.w))
      if (cancelled) return
      wrap.dataset.ready = 'true'
      drawAt(request.page, render, request.quote, 'smooth', true)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.seq, sizes.length])

  // kéo đổi độ rộng
  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = effW
    let last = startW
    let raf = 0
    const move = (ev: MouseEvent) => {
      last = Math.max(Math.min(MIN_W, maxAllowed), Math.min(maxAllowed, startW + (startX - ev.clientX)))
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), setDragW(last)))
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      setDragW(null)
      updateSettings({ pdfPanelWidth: last })
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  const setZoom = (z: number) => {
    resetRenders() // highlight được vẽ lại sau khi trang render ở tỉ lệ mới
    updateSettings({ pdfZoom: Math.round(Math.max(0.6, Math.min(2.5, z)) * 100) / 100 })
  }
  const goto = (n: number) => {
    const w = wraps.current[n - 1]
    if (w) scrollRef.current?.scrollTo({ top: w.offsetTop - 8, behavior: 'smooth' })
  }

  return (
    <aside
      className={'pdf-panel' + (open ? ' open' : '')}
      data-testid="pdf-panel"
      data-open={open ? 'true' : 'false'}
      style={{ width: open ? effW : 0, transition: dragW !== null ? 'none' : undefined }}
      aria-hidden={!open}
    >
      <div className="pdf-resize" onMouseDown={startDrag} title="Kéo để đổi độ rộng" />
      <div className="pdf-inner" style={{ width: effW }}>
        <div className="pdf-bar">
          <div className="pdf-title" data-testid="pdf-title">
            {curPage <= 1 ? 'Bìa' : `Trang ${curPage - 1}`} · {sectionOf(curPage)}
          </div>
          <form
            className="pdf-jump"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(jump)
              if (n >= 1 && n <= 15) goto(n + 1)
              setJump('')
            }}
          >
            <input value={jump} onChange={(e) => setJump(e.target.value.replace(/\D/g, ''))} placeholder="Trang" aria-label="Nhảy tới trang" />
          </form>
          <button className="pdf-btn" onClick={() => setZoom(zoom - 0.15)} aria-label="Thu nhỏ">−</button>
          <button className="pdf-btn" onClick={() => setZoom(zoom + 0.15)} aria-label="Phóng to">+</button>
          <button className="pdf-btn" data-testid="pdf-close" onClick={() => setPdfOpen(false)} aria-label="Đóng PDF">Đóng</button>
        </div>
        <div className="pdf-scroll" style={settling ? { overflowX: 'hidden' } : undefined} ref={scrollRef} onScroll={onScroll} data-testid="pdf-scroll">
          {Array.from({ length: sizes.length || 16 }, (_, i) => (
            <div
              key={i}
              className="pdf-page"
              data-page={i + 1}
              ref={(el) => {
                wraps.current[i] = el
              }}
            />
          ))}
        </div>
      </div>
    </aside>
  )
}

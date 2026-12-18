import { useEffect, useLayoutEffect, useRef } from 'react'
import { BookOpen, Layers, Zap } from 'lucide-react'
import { isQuestion, shouldRemindExam } from '@shared/exam'
import { useApp } from '../store'
import { CONCEPT_BY_ID } from '../content'
import { CardView } from './CardView'
import { FeedFilter } from './FeedFilter'
import { SummaryCard } from './SummaryCard'
import { Switch } from './ui'
import { PageHeader } from './Page'
import { shuffledOrder } from './util'
import { Button } from '@/components/ui/button'

const DWELL_MS = 600
const AUTO_OPEN_MS = 300

export function Feed({ review = false }: { review?: boolean }) {
  const items = useApp((s) => s.items)
  const activeIndex = useApp((s) => s.activeIndex)
  const feedKind = useApp((s) => s.feedKind)
  const progress = useApp((s) => s.progress)
  const pdfOpen = useApp((s) => s.pdfOpen)
  const sessionTarget = useApp((s) => s.sessionTarget)
  const { startFeed, setPdfOpen, updateSettings, setRoute, startExam } = useApp.getState()
  const scrollRef = useRef<HTMLDivElement>(null)
  const firstKey = useRef<string | null>(null)
  const opened = useRef<Set<string>>(new Set())
  const { autoOpenPdf, sessionMode } = progress.settings

  const scrollToItem = (i: number, smooth = true) => {
    scrollRef.current?.querySelector<HTMLElement>(`[data-item="${i}"]`)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  }

  useLayoutEffect(() => {
    const k = items[0]?.key ?? null
    if (firstKey.current === null) scrollToItem(useApp.getState().activeIndex, false)
    else if (k !== firstKey.current && scrollRef.current) scrollRef.current.scrollTop = 0
    firstKey.current = k
  }, [items[0]?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const h = e.rootBounds?.height ?? root.clientHeight
          if (e.intersectionRatio >= 0.6 || (e.isIntersecting && e.intersectionRect.height >= h * 0.6)) {
            const i = Number((e.target as HTMLElement).dataset.item)
            if (useApp.getState().activeIndex !== i) useApp.getState().setActive(i)
          }
        }
      },
      { root, threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] }
    )
    root.querySelectorAll('[data-item]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items])

  const activeItem = items[activeIndex]
  const activeKey = activeItem?.key
  useEffect(() => {
    if (!activeItem?.card) return
    const t = setTimeout(() => {
      const s = useApp.getState()
      s.markSeen(activeItem.key)
    }, DWELL_MS)
    // Tự mở sách chỉ với thẻ khái niệm / bạn có biết (không lộ đáp án). Câu hỏi và hiểu lầm mở sau khi trả lời / lật sự thật.
    const c = activeItem.card
    const auto =
      (c.type === 'concept' || c.type === 'didyouknow') && autoOpenPdf && !opened.current.has(activeItem.key)
        ? setTimeout(() => {
            opened.current.add(activeItem.key)
            useApp.getState().openSource(c.source)
          }, AUTO_OPEN_MS)
        : undefined
    return () => {
      clearTimeout(t)
      clearTimeout(auto)
    }
  }, [activeKey, autoOpenPdf]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const go = (d: number) => {
      const s = useApp.getState()
      const i = Math.max(0, Math.min(s.items.length - 1, s.activeIndex + d))
      s.setActive(i)
      scrollToItem(i)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,select,[contenteditable="true"]')) return
      const s = useApp.getState()
      const k = e.key
      const it = s.items[s.activeIndex]
      if (k === 'ArrowDown' || k === 'j') go(1)
      else if (k === 'ArrowUp' || k === 'k') go(-1)
      else if (k === 'p' || k === 'P') s.setPdfOpen(!s.pdfOpen)
      else if ((k === 's' || k === 'S') && it?.card) s.toggleSave(it.card.id)
      else if (/^[1-4]$/.test(k) && it?.card && isQuestion(it.card) && !s.answered[it.key]) {
        const order = shuffledOrder(it.key, it.card.options.length)
        const o = order[Number(k) - 1]
        if (o !== undefined) s.answerQuestion(it.key, o)
      } else if (k === ' ' || k === 'Enter') {
        if (t.closest('button,a,summary')) return
        if (it?.card && !isQuestion(it.card) && !s.graded[it.key]) s.gradeCard(it.key, 'good')
        else go(1)
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isFeed = feedKind.kind === 'feed' && !review
  const title = review ? 'Ôn hôm nay' : feedKind.kind === 'concept' ? `Ôn: ${CONCEPT_BY_ID.get(feedKind.conceptId)?.name ?? 'khái niệm'}` : feedKind.kind === 'cards' ? (feedKind.title ? `Chuẩn bị: ${feedKind.title}` : 'Thẻ đã chọn') : feedKind.kind === 'filter' ? 'Lọc feed' : 'Feed'
  const done = Math.min(activeIndex + 1, Math.max(sessionTarget, 1))
  const pct = sessionTarget ? Math.min(100, Math.round((done / sessionTarget) * 100)) : 0

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="feed-col">
      <PageHeader title={isFeed ? '' : title}>
        {isFeed && (
          <div className="mr-auto flex items-center gap-3" role="group" aria-label="Chế độ phiên">
            <div className="flex rounded-lg bg-muted p-0.5 text-[13px] font-medium">
              {([['quick', Zap, 12, 'Nhanh, khoảng 12 thẻ'], ['standard', Layers, 40, 'Chuẩn, khoảng 40 thẻ']] as const).map(([m, Icon, n, tip]) => (
                <button key={m} type="button" title={tip} aria-label={tip} aria-pressed={sessionMode === m} onClick={() => startFeed({ kind: 'feed' }, m)} className={`flex items-center gap-1.5 rounded-md px-3 py-1 ${sessionMode === m ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                  <Icon className="size-3.5" />
                  {n}
                </button>
              ))}
            </div>
            <span className="whitespace-nowrap text-[13px] text-muted-foreground @max-[640px]:hidden">{done} / {sessionTarget}</span>
          </div>
        )}
        {(isFeed || feedKind.kind === 'filter') && <FeedFilter />}
        {!isFeed && !review && (
          <Button type="button" size="sm" variant="outline" onClick={() => setRoute('feed')}>
            Về Feed
          </Button>
        )}
        <span className="flex items-center gap-2 whitespace-nowrap text-[13px] opacity-80 @max-[600px]:hidden">
          <BookOpen className="size-3.5" /> Tự mở
        </span>
        <Switch checked={autoOpenPdf} onChange={(v) => updateSettings({ autoOpenPdf: v })} label="Tự động mở PDF" testId="autoopen-toggle" />
        <Button type="button" size="sm" variant="outline" aria-pressed={pdfOpen} aria-label={pdfOpen ? 'Đóng sách' : 'Mở sách'} title="Mở/đóng sách (P)" onClick={() => setPdfOpen(!pdfOpen)}>
          <BookOpen /> <kbd className="rounded bg-muted px-1.5 text-xs font-medium text-muted-foreground">P</kbd>
        </Button>
      </PageHeader>

      {isFeed && shouldRemindExam(progress) && (
        <div className="mx-auto mt-3 flex w-[640px] max-w-full items-center gap-3 rounded-xl bg-muted px-4 py-2.5 text-sm">
          <span className="flex-1">Đã đến lúc làm bài kiểm tra để xem bạn nhớ được bao nhiêu.</span>
          <Button type="button" size="sm" onClick={() => startExam(20)}>
            Làm bài
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="m-auto max-w-sm text-center">
          <h2 className="font-serif text-2xl font-semibold">{review ? 'Hôm nay không còn thẻ đến hạn' : 'Chưa có thẻ nào để hiện'}</h2>
          <p className="my-3 text-muted-foreground">{review ? 'Bạn đã ôn xong. Quay lại Feed để học thẻ mới.' : 'Thử bắt đầu lại phiên.'}</p>
          <Button type="button" onClick={() => setRoute('feed')}>
            Về Feed
          </Button>
        </div>
      ) : (
        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-x-0 top-0 z-10 mx-auto h-1 w-[640px] max-w-[calc(100%-48px)] overflow-hidden rounded-full bg-border/80" aria-hidden>
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
          </div>
          <div
            className="feed-snap h-full overflow-y-auto"
            data-testid="feed"
            ref={scrollRef}
            onClick={(e) => {
              if (e.detail > 0) (e.target as HTMLElement).closest('button')?.blur()
            }}
          >
            {items.map((it, i) => (
              <section aria-label={`Thẻ ${i + 1} trên ${items.length}`} className="flex h-full min-h-full items-center justify-center overflow-y-auto px-6 py-10" key={it.key} data-item={i}>
                <div className="w-[640px] max-w-full">{it.summary ? <SummaryCard /> : it.card ? <CardView itemKey={it.key} card={it.card} /> : null}</div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Search } from 'lucide-react'
import { search } from '@shared/search'
import { useApp } from '../store'
import { CARDS, CARD_BY_ID, CONCEPTS, CONCEPT_BY_ID, TYPE_LABEL, printedPage } from '../content'

export function SearchDialog() {
  const open = useApp((s) => s.searchOpen)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const hits = useMemo(() => search(CARDS, CONCEPTS, q), [q])
  useEffect(() => {
    if (open) {
      setQ('')
      setSel(0)
      setTimeout(() => ref.current?.focus(), 0)
    }
  }, [open])
  useEffect(() => setSel(0), [q])
  if (!open) return null
  const close = () => useApp.getState().setSearchOpen(false)
  const go = (i: number) => {
    const h = hits[i]
    if (!h) return
    const s = useApp.getState()
    if (h.kind === 'concept') s.startFeed({ kind: 'concept', conceptId: h.id })
    else s.startFeed({ kind: 'cards', ids: [h.id], title: undefined })
    useApp.setState({ route: 'feed' })
    close()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[12vh]" onMouseDown={close} data-testid="search-dialog">
      <div className="w-[600px] max-w-[92vw] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Tìm kiếm">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Search className="size-[18px] text-muted-foreground" />
          <input
            ref={ref}
            data-testid="search-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
              else if (e.key === 'ArrowDown') (setSel(Math.min(hits.length - 1, sel + 1)), e.preventDefault())
              else if (e.key === 'ArrowUp') (setSel(Math.max(0, sel - 1)), e.preventDefault())
              else if (e.key === 'Enter') go(sel)
            }}
            placeholder="Tìm thẻ, khái niệm, câu trong sách..."
            className="flex-1 bg-transparent text-base outline-none"
          />
          <kbd className="rounded bg-muted px-1.5 text-xs text-muted-foreground">esc</kbd>
        </div>
        <ul className="m-0 max-h-[52vh] list-none overflow-y-auto p-1.5" data-testid="search-results" aria-live="polite" aria-label="Kết quả tìm kiếm">
          {q.trim() && hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Không thấy kết quả.</li>}
          {hits.map((h, i) => {
            const card = h.kind === 'card' ? CARD_BY_ID.get(h.id) : undefined
            const src = card && 'source' in card ? card.source : null
            return (
              <li key={h.kind + h.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${i === sel ? 'bg-muted' : ''}`} onMouseEnter={() => setSel(i)}>
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => go(i)}>
                  <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{h.kind === 'concept' ? 'Khái niệm' : TYPE_LABEL[card!.type]}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{h.title}</span>
                  {card && <span className="shrink-0 text-xs text-muted-foreground">{CONCEPT_BY_ID.get(card.conceptId)?.name}</span>}
                </button>
                {src && (
                  <button type="button" className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground" title="Xem trong sách" onClick={() => (useApp.getState().openSource(src), close())}>
                    <BookOpen className="size-3.5" /> {printedPage(src.page)}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

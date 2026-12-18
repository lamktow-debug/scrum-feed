import { CircleCheck, Flag, RefreshCw, Rows2 } from 'lucide-react'
import { useApp } from '../store'
import { CONCEPT_BY_ID } from '../content'
import { chapterOf } from '../lib/chapter'
import { Chip } from './Chip'
import { Button } from '@/components/ui/button'

export function SummaryCard() {
  const stats = useApp((s) => s.stats)
  const feedKind = useApp((s) => s.feedKind)
  const startFeed = useApp((s) => s.startFeed)
  const rows = [
    { icon: CircleCheck, n: String(stats.right), l: 'trả lời đúng', c: 'var(--c2)' },
    { icon: RefreshCw, n: String(stats.wrong), l: 'cần ôn lại', c: 'var(--c3)' },
    { icon: Rows2, n: String(stats.seen), l: 'thẻ đã xem', c: 'var(--c1)' }
  ]
  return (
    <article data-testid="summary">
      <h2 className="mb-6 mt-0 flex items-center gap-3 font-serif text-[34px] font-semibold leading-tight tracking-tight">
        <Flag className="size-7 text-primary" /> Hết một phiên rồi
      </h2>
      <div className="mb-6">
        {rows.map((r) => (
          <div key={r.l} className="flex items-center gap-3.5 border-b py-3.5">
            <r.icon className="size-[22px]" style={{ color: r.c }} />
            <b className="w-24 text-[22px] font-semibold">{r.n}</b>
            <span className="text-muted-foreground">{r.l}</span>
          </div>
        ))}
      </div>
      {stats.weakConcepts.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {stats.weakConcepts.map((id) => (
            <Chip key={id} color={chapterOf(id).color}>
              {CONCEPT_BY_ID.get(id)?.name ?? id}
            </Chip>
          ))}
        </div>
      )}
      <p className="text-sm text-muted-foreground">Bạn vẫn có thể vuốt tiếp để học thêm.</p>
      <div className="mt-4 flex gap-2.5">
        <Button type="button" className="rounded-full" onClick={() => startFeed(feedKind)}>
          <RefreshCw /> Bắt đầu phiên mới
        </Button>
      </div>
    </article>
  )
}

import { ClipboardCheck } from 'lucide-react'
import { ASSESS_ITEMS, RATING_LABEL, summarizeAssess } from '@shared/assess'
import { useApp } from '../store'
import { CONCEPT_BY_ID } from '../content'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

const NONE: Record<string, number> = {}

export function AssessView() {
  const ratings = useApp((s) => s.progress.assess?.ratings ?? NONE)
  const setAssess = useApp((s) => s.setAssess)
  const sum = summarizeAssess(ratings)
  const learn = (conceptId: string) => {
    useApp.getState().startFeed({ kind: 'concept', conceptId })
    useApp.setState({ route: 'feed' })
  }
  return (
    <>
      <PageHeader title="Team tôi đang làm Scrum đến đâu" icon={<ClipboardCheck className="size-4" />} />
      <PageBody>
        <p className="mb-5 max-w-[680px] text-muted-foreground">Với mỗi câu, chọn tình hình thật ở team bạn. Mỗi câu là một điều Scrum Guide mô tả; chỗ nào lệch thì app gợi ý khái niệm cần học.</p>
        <div className="flex flex-wrap items-start gap-8">
          <ol className="m-0 min-w-[420px] max-w-[680px] flex-1 list-none p-0" data-testid="assess-list">
            {ASSESS_ITEMS.map((it, i) => (
              <li key={it.id} className="border-b py-4">
                <div className="mb-2.5 flex gap-3">
                  <span className="w-6 shrink-0 text-sm text-muted-foreground">{i + 1}.</span>
                  <div>
                    <div className="leading-relaxed">{it.text}</div>
                    <div className="text-xs text-muted-foreground">{CONCEPT_BY_ID.get(it.conceptId)?.name}</div>
                  </div>
                </div>
                <div className="ml-9 flex rounded-lg bg-muted p-0.5 text-[13px] font-medium" style={{ width: 'fit-content' }} role="radiogroup" aria-label={it.text}>
                  {RATING_LABEL.map((l, r) => (
                    <button key={l} type="button" role="radio" aria-checked={ratings[it.id] === r} data-testid={`assess-${it.id}-${r}`} onClick={() => setAssess(it.id, r)} className={`rounded-md px-3 py-1 ${ratings[it.id] === r ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <aside className="sticky top-0 w-[300px] shrink-0 rounded-2xl border bg-card p-5" data-testid="assess-summary" aria-live="polite">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Kết quả</div>
            <div className="my-1 font-serif text-4xl font-semibold">{sum.answered ? Math.round(sum.score * 100) : '—'}{sum.answered ? '%' : ''}</div>
            <div className="mb-4 text-sm text-muted-foreground">Đã chấm {sum.answered}/{sum.total} câu</div>
            {sum.gaps.length > 0 ? (
              <>
                <div className="mb-2 text-sm font-semibold">Chỗ còn lệch</div>
                <ul className="m-0 list-none space-y-2 p-0">
                  {sum.gaps.map((g) => (
                    <li key={g.id} className="rounded-lg bg-muted px-3 py-2 text-[13.5px]">
                      <div className="mb-1.5 leading-snug">{g.text}</div>
                      <Button type="button" size="sm" variant="outline" onClick={() => learn(g.conceptId)}>
                        Học: {CONCEPT_BY_ID.get(g.conceptId)?.name}
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              sum.answered > 0 && <p className="text-sm text-muted-foreground">Không còn chỗ lệch trong các câu đã chấm.</p>
            )}
          </aside>
        </div>
      </PageBody>
    </>
  )
}

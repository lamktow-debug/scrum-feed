import { useMemo, useState } from 'react'
import { AlertTriangle, CircleCheck, Clock, RefreshCw, SquareCheckBig, Target } from 'lucide-react'
import { useApp, masteryOf, dueCards } from '../store'
import { CARDS, CONCEPTS, GROUPS } from '../content'
import { cardTitle } from './ui'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

const LEVEL_NAME = ['Chưa học', 'Yếu', 'Đang vững', 'Thành thạo']
const shade = (color: string, level: number): { bg: string; fg: string } =>
  level === 0 ? { bg: 'var(--muted)', fg: 'var(--muted-foreground)' } : level === 1 ? { bg: `color-mix(in srgb, ${color} 22%, var(--card))`, fg: 'var(--foreground)' } : level === 2 ? { bg: `color-mix(in srgb, ${color} 52%, var(--card))`, fg: 'var(--foreground)' } : { bg: color, fg: 'var(--background)' }

export function MapView() {
  const progress = useApp((s) => s.progress)
  const [sel, setSel] = useState<string | null>(null)
  const m = useMemo(() => masteryOf(progress), [progress])
  const concept = CONCEPTS.find((c) => c.id === sel)
  const all = CONCEPTS.map((c) => m[c.id]?.score ?? 0)
  const overall = Math.round((all.reduce((a, b) => a + b, 0) / Math.max(1, all.length)) * 100)
  const learned = CONCEPTS.filter((c) => (m[c.id]?.attempts ?? 0) > 0).length
  const last = progress.exams[progress.exams.length - 1]
  const weakCards = concept
    ? CARDS.filter((c) => c.conceptId === concept.id).filter((c) => {
        const s = progress.srs[c.id]
        return !!s && (s.lapses > 0 || s.lastGrade === 'again')
      })
    : []
  const review = (id: string) => {
    useApp.getState().startFeed({ kind: 'concept', conceptId: id })
    useApp.setState({ route: 'feed' })
  }
  const stat = (Icon: typeof Target, n: string, l: string, c: string) => (
    <div className="mr-6 flex items-center gap-2.5 border-r pr-6 last:mr-0 last:border-0">
      <Icon className="size-5" style={{ color: c }} />
      <b className="text-xl font-semibold">{n}</b>
      <span className="text-[13px] text-muted-foreground">{l}</span>
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader title="Bản đồ thành thạo" />
        <PageBody>
          <div className="mb-4 flex flex-wrap items-center">
            {stat(Target, `${overall}%`, 'tổng thể', 'var(--c2)')}
            {stat(CircleCheck, `${learned}/${CONCEPTS.length}`, 'đã học', 'var(--c1)')}
            {stat(Clock, String(dueCards(progress).length), 'đến hạn', 'var(--c3)')}
            {stat(SquareCheckBig, last ? `${last.correct}/${last.total}` : '—', 'kiểm tra', 'var(--c4)')}
          </div>
          <div className="mb-5 flex flex-wrap gap-4 text-[12.5px] text-muted-foreground" aria-label="Chú giải">
            {LEVEL_NAME.map((l, i) => (
              <span key={l} className="flex items-center gap-1.5">
                <i className="size-3.5 rounded" style={{ background: shade('var(--c2)', i).bg }} /> {l} {['0%', '1–39%', '40–74%', '75%+'][i]}
              </span>
            ))}
          </div>
          {GROUPS.map((g, gi) => {
            const list = CONCEPTS.filter((c) => c.group === g.id)
            if (!list.length) return null
            const color = `var(--c${(gi % 4) + 1})`
            const avg = Math.round((list.reduce((a, c) => a + (m[c.id]?.score ?? 0), 0) / list.length) * 100)
            return (
              <section key={g.id} className="mb-5">
                <h3 className="mb-2 flex items-center text-[13px] font-semibold" style={{ color }}>
                  {g.name}
                  <span className="ml-auto font-medium text-muted-foreground">{avg}%</span>
                </h3>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
                  {list.map((c) => {
                    const mm = m[c.id]
                    const pct = Math.round(mm.score * 100)
                    const { bg, fg } = shade(color, mm.level)
                    return (
                      <button type="button" key={c.id} aria-pressed={sel === c.id} onClick={() => setSel(c.id)} className={`rounded-[10px] px-3.5 py-2.5 text-left text-[13.5px] font-medium leading-snug ${sel === c.id ? 'ring-2 ring-foreground' : ''}`} style={{ background: bg, color: fg }}>
                        <span className="flex items-baseline justify-between gap-2">
                          <span>{c.name}</span>
                          <b className="text-[17px] font-semibold">{pct}%</b>
                        </span>
                        <span className="mt-1.5 block h-1 rounded-full bg-black/15"><i className="block h-1 rounded-full" style={{ width: `${pct}%`, background: mm.level ? fg : 'var(--muted-foreground)' }} /></span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </PageBody>
      </div>
      {concept && (
        <aside className="w-[310px] shrink-0 overflow-y-auto border-l bg-muted/50 p-5" aria-live="polite">
          <h2 className="m-0 font-serif text-[22px] font-semibold">{concept.name}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{concept.summary}</p>
          <div className="my-3 text-[40px] font-semibold leading-none">{Math.round(m[concept.id].score * 100)}%</div>
          {([[Target, 'Chính xác', `${Math.round(m[concept.id].accuracy * 100)}%`], [Clock, 'Nhớ lâu', `${Math.round(m[concept.id].matureRatio * 100)}%`], [RefreshCw, 'Đã trả lời', `${m[concept.id].attempts} lần`]] as const).map(([I, l, v]) => (
            <div key={l} className="flex items-center gap-2.5 border-b py-2 text-sm">
              <I className="size-4 text-muted-foreground" />
              <span className="flex-1 text-muted-foreground">{l}</span>
              <b className="font-semibold">{v}</b>
            </div>
          ))}
          <h4 className="mb-1 mt-4 text-sm font-semibold">Thẻ yếu</h4>
          {weakCards.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có thẻ yếu.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
              {weakCards.map((c) => (
                <li key={c.id} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bad-text" /> {cardTitle(c)}
                </li>
              ))}
            </ul>
          )}
          <Button type="button" className="mt-5 rounded-full" onClick={() => review(concept.id)}>
            <RefreshCw /> Ôn khái niệm này
          </Button>
        </aside>
      )}
    </div>
  )
}

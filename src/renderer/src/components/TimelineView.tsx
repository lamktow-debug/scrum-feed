import { CalendarDays, ChartGantt, Flag, Play } from 'lucide-react'
import { addDays, daysBetween } from '@shared/plan'
import { useApp, todayStr } from '../store'
import { GROUPS, CONCEPTS } from '../content'
import { lessonsOf, planOf } from '../lib/lessons'
import { PageBody, PageHeader } from './Page'

const WEEKS = 6
const DAYS = WEEKS * 7
const fmt = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`

export function TimelineView() {
  const progress = useApp((s) => s.progress)
  const plan = planOf(progress)
  const today = todayStr()
  const origin = plan.sprints[0].start
  const pos = (iso: string) => Math.max(0, Math.min(100, (daysBetween(origin, iso) / DAYS) * 100))
  const width = (a: string, b: string) => Math.max(1.5, pos(addDays(b, 1)) - pos(a))
  const pctOf = (ids: string[]) => (ids.length ? Math.round(lessonsOf(progress, ids).reduce((s, l) => s + l.pct, 0) / ids.length) : 0)
  const weekLabels = Array.from({ length: WEEKS }, (_, i) => fmt(addDays(origin, i * 7)))
  const rows = GROUPS.map((g, gi) => {
    const ids = CONCEPTS.filter((c) => c.group === g.id).map((c) => c.id)
    const spans = plan.sprints.filter((s) => s.items.some((x) => ids.includes(x)))
    return { g, color: `var(--c${(gi % 4) + 1})`, ids, from: spans[0]?.start, to: spans[spans.length - 1]?.end }
  })
  const Label = ({ icon, text }: { icon: React.ReactNode; text: string }) => <div className="flex h-9 items-center gap-2 px-3.5 text-sm font-medium">{icon}{text}</div>
  return (
    <>
      <PageHeader title="Timeline" icon={<ChartGantt className="size-4" />}>
        <span className="text-[13px] opacity-80">{WEEKS} tuần từ {fmt(origin)}</span>
      </PageHeader>
      <PageBody>
        <div className="grid overflow-hidden rounded-xl border bg-card" style={{ gridTemplateColumns: '210px 1fr' }} data-testid="timeline">
          <div className="border-b bg-muted" />
          <div className="relative h-9 border-b bg-muted">
            {weekLabels.map((w, i) => <span key={w} className="absolute top-2 text-xs font-medium text-muted-foreground" style={{ left: `${(i / WEEKS) * 100}%`, width: `${100 / WEEKS}%`, textAlign: 'center' }}>{w}</span>)}
          </div>
          <div className="relative">
            <Label icon={<Play className="size-[18px] text-primary" />} text="Sprint học" />
            {rows.map((r) => <Label key={r.g.id} icon={<CalendarDays className="size-[18px]" style={{ color: r.color }} />} text={r.g.name} />)}
            <Label icon={<Flag className="size-[18px]" />} text="Mốc kiểm tra" />
          </div>
          <div className="relative" style={{ backgroundImage: `repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px ${100 / WEEKS}%)` }}>
            <div className="relative h-9">
              {plan.sprints.map((s) => {
                const cur = s === plan.sprints[plan.sprints.length - 1]
                return <div key={s.id} className={`absolute top-1.5 flex h-6 items-center justify-between rounded-md px-2 text-xs font-semibold ${cur ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`} style={{ left: `${pos(s.start)}%`, width: `${width(s.start, s.end)}%` }}>{s.id}<span>{pctOf(s.items)}%</span></div>
              })}
            </div>
            {rows.map((r) => (
              <div key={r.g.id} className="relative h-9">
                {r.from && r.to ? (
                  <div className="absolute top-1.5 flex h-6 items-center justify-end rounded-md px-2 text-xs font-semibold" style={{ left: `${pos(r.from)}%`, width: `${width(r.from, r.to)}%`, background: r.color, color: 'var(--background)' }}>{pctOf(r.ids)}%</div>
                ) : (
                  <span className="absolute left-3 top-2.5 text-xs text-muted-foreground">Chưa lên kế hoạch</span>
                )}
              </div>
            ))}
            <div className="relative h-9">
              {progress.exams.map((e) => {
                const d = new Date(e.t).toISOString().slice(0, 10)
                return <span key={e.t} title={`Kiểm tra ${fmt(d)}: ${e.correct}/${e.total}`} className="absolute top-2.5 size-4 rotate-45 rounded-sm" style={{ left: `${pos(d)}%`, background: 'var(--c4)' }} />
              })}
            </div>
            <div className="absolute inset-y-0 w-0.5" style={{ left: `${pos(today)}%`, background: 'var(--c4)' }} title="Hôm nay" />
          </div>
        </div>
      </PageBody>
    </>
  )
}
